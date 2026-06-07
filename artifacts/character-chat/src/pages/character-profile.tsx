import { useGetCharacter, useCreateConversation, useToggleFavorite, getGetCharacterQueryKey, useDeleteCharacter, useForkCharacter } from "@workspace/api-client-react";
import { useRoute, Link, useLocation } from "wouter";
import { Heart, MessageSquare, Edit, Trash2, Tag, ChevronLeft, GitFork, ThumbsUp, ThumbsDown, Zap, Flame, BookOpen, Scroll, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export default function CharacterProfile() {
  const [, params] = useRoute("/characters/:id");
  const [, setLocation] = useLocation();
  const id = parseInt(params?.id || "0");
  
  const { data: character, isLoading } = useGetCharacter(id);
  
  const createConversation = useCreateConversation();
  const toggleFavorite = useToggleFavorite();
  const deleteCharacter = useDeleteCharacter();
  const forkCharacter = useForkCharacter();
  const queryClient = useQueryClient();

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto space-y-8">
        <Skeleton className="w-full h-64 rounded-xl" />
        <div className="space-y-4">
          <Skeleton className="h-12 w-1/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
    );
  }

  if (!character) {
    return <div className="p-10 text-center text-muted-foreground">Character not found</div>;
  }

  const handleStartChat = async () => {
    try {
      const conv = await createConversation.mutateAsync({ data: { characterId: character.id } });
      setLocation(`/chat/${conv.id}`);
    } catch {
      toast.error("Failed to start conversation");
    }
  };

  const handleToggleFavorite = async () => {
    try {
      await toggleFavorite.mutateAsync({ id: character.id });
      queryClient.setQueryData(getGetCharacterQueryKey(id), (old: any) =>
        old ? { ...old, isFavorite: !old.isFavorite } : old
      );
      toast.success(character.isFavorite ? "Removed from favorites" : "Added to favorites");
    } catch {
      toast.error("Failed to update favorites");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this character? This cannot be undone.")) return;
    try {
      await deleteCharacter.mutateAsync({ id: character.id });
      toast.success("Character deleted");
      setLocation("/");
    } catch {
      toast.error("Failed to delete character");
    }
  };

  const handleFork = async () => {
    try {
      const forked = await forkCharacter.mutateAsync({ id: character.id });
      toast.success(`Remixed as "${forked.name}"`);
      setLocation(`/characters/${forked.id}/edit`);
    } catch {
      toast.error("Failed to remix character");
    }
  };

  const coverBg = character.coverImageUrl || character.avatarUrl;

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative h-64 md:h-80 w-full">
        <div className="absolute inset-0 bg-muted">
          {coverBg && (
            <img src={coverBg} alt={character.name} className="w-full h-full object-cover opacity-40 blur-sm" />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent" />
        
        <div className="absolute top-4 left-4 z-10">
          <Link href="/">
            <Button variant="ghost" size="icon" className="bg-black/20 hover:bg-black/40 text-white rounded-full">
              <ChevronLeft className="w-6 h-6" />
            </Button>
          </Link>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 max-w-5xl mx-auto flex flex-col md:flex-row items-end md:items-center gap-6 translate-y-12">
          <Avatar className="w-28 h-28 md:w-40 md:h-40 border-4 border-background shadow-xl shrink-0">
            <AvatarImage src={character.avatarUrl || undefined} className="object-cover" />
            <AvatarFallback className="bg-primary/20 text-primary text-4xl font-bold">
              {character.name.charAt(0)}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 w-full space-y-2 pb-2 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <Badge variant="secondary" className="mb-2 uppercase tracking-wider">{character.category}</Badge>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground break-words">
                  {character.name}
                </h1>
              </div>
              
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleToggleFavorite}
                  className={character.isFavorite ? "text-destructive border-destructive/50 bg-destructive/10" : ""}
                >
                  <Heart className={`w-4 h-4 ${character.isFavorite ? "fill-destructive" : ""}`} />
                </Button>
                <Button variant="outline" size="sm" onClick={handleFork} className="gap-2">
                  <GitFork className="w-4 h-4" />
                  Remix
                </Button>
                <Button onClick={handleStartChat} className="gap-2 px-5">
                  <MessageSquare className="w-4 h-4" />
                  Start Chat
                </Button>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-2 pt-1">
              {character.tags.map(tag => (
                <Badge key={tag} variant="outline" className="bg-card text-muted-foreground border-border text-xs">
                  <Tag className="w-2.5 h-2.5 mr-1" />
                  {tag}
                </Badge>
              ))}
              <Badge variant="outline" className="bg-card text-muted-foreground border-border text-xs ml-auto">
                <MessageSquare className="w-2.5 h-2.5 mr-1" />
                {character.interactionCount.toLocaleString()} interactions
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="max-w-5xl mx-auto px-6 md:px-10 pt-20 pb-20 grid grid-cols-1 md:grid-cols-3 gap-10">
        
        <div className="md:col-span-2 space-y-8">
          <section className="space-y-3">
            <h2 className="text-xl font-bold border-b border-border pb-2">About</h2>
            <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {character.description}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold border-b border-border pb-2">Personality</h2>
            <div className="bg-card p-5 rounded-xl border border-card-border text-card-foreground leading-relaxed whitespace-pre-wrap text-sm">
              {character.personality}
            </div>
          </section>

          {(character.likes || character.dislikes || character.fears || character.weaknesses) && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold border-b border-border pb-2">Character Traits</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {character.likes && (
                  <div className="bg-card p-4 rounded-xl border border-card-border space-y-2">
                    <div className="flex items-center gap-2 text-green-500 font-semibold text-sm">
                      <ThumbsUp className="w-4 h-4" /> Likes
                    </div>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{character.likes}</p>
                  </div>
                )}
                {character.dislikes && (
                  <div className="bg-card p-4 rounded-xl border border-card-border space-y-2">
                    <div className="flex items-center gap-2 text-red-500 font-semibold text-sm">
                      <ThumbsDown className="w-4 h-4" /> Dislikes
                    </div>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{character.dislikes}</p>
                  </div>
                )}
                {character.fears && (
                  <div className="bg-card p-4 rounded-xl border border-card-border space-y-2">
                    <div className="flex items-center gap-2 text-yellow-500 font-semibold text-sm">
                      <Flame className="w-4 h-4" /> Fears
                    </div>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{character.fears}</p>
                  </div>
                )}
                {character.weaknesses && (
                  <div className="bg-card p-4 rounded-xl border border-card-border space-y-2">
                    <div className="flex items-center gap-2 text-blue-500 font-semibold text-sm">
                      <Shield className="w-4 h-4" /> Weaknesses
                    </div>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{character.weaknesses}</p>
                  </div>
                )}
              </div>
            </section>
          )}

          {character.speechStyle && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold border-b border-border pb-2 flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary" /> Speech Style
              </h2>
              <div className="bg-card p-4 rounded-xl border border-card-border text-sm text-muted-foreground whitespace-pre-wrap">
                {character.speechStyle}
              </div>
            </section>
          )}

          {character.backstory && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold border-b border-border pb-2 flex items-center gap-2">
                <Scroll className="w-5 h-5 text-primary" /> Backstory
              </h2>
              <div className="text-muted-foreground leading-relaxed whitespace-pre-wrap text-sm">
                {character.backstory}
              </div>
            </section>
          )}

          {character.scenario && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold border-b border-border pb-2 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" /> Scenario
              </h2>
              <div className="bg-sidebar p-5 rounded-xl border border-sidebar-border text-sidebar-foreground font-serif italic leading-relaxed text-sm">
                {character.scenario}
              </div>
            </section>
          )}

          {character.lorebook && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold border-b border-border pb-2">Knowledge Base</h2>
              <div className="bg-card p-5 rounded-xl border border-card-border text-card-foreground text-sm leading-relaxed whitespace-pre-wrap">
                {character.lorebook}
              </div>
            </section>
          )}
        </div>

        <div className="space-y-5">
          <div className="bg-card p-5 rounded-xl border border-card-border space-y-5">
            <h3 className="font-semibold text-base">Character Info</h3>
            
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-muted-foreground block mb-1">Visibility</span>
                <Badge variant={character.isPublic ? "default" : "secondary"}>
                  {character.isPublic ? "Public" : "Private"}
                </Badge>
              </div>
              
              {character.relationshipStatus && (
                <div>
                  <span className="text-muted-foreground block mb-1">Relationship</span>
                  <span className="font-medium">{character.relationshipStatus}</span>
                </div>
              )}
              
              <div>
                <span className="text-muted-foreground block mb-1">Created</span>
                <span className="font-medium">{new Date(character.createdAt).toLocaleDateString()}</span>
              </div>

              <div>
                <span className="text-muted-foreground block mb-1">Interactions</span>
                <span className="font-medium">{character.interactionCount.toLocaleString()}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-border flex flex-col gap-2">
              <Link href={`/characters/${character.id}/edit`}>
                <Button variant="outline" className="w-full justify-start">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Character
                </Button>
              </Link>
              <Button variant="outline" className="w-full justify-start" onClick={handleFork}>
                <GitFork className="w-4 h-4 mr-2" />
                Remix / Fork
              </Button>
              <Button variant="destructive" className="w-full justify-start bg-destructive/10 text-destructive hover:bg-destructive/20" onClick={handleDelete}>
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Character
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
