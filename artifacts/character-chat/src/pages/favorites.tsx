import { useListCharacters, useToggleFavorite, getListCharactersQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Heart, MessageSquare } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export default function Favorites() {
  const { data: characters, isLoading } = useListCharacters({ isFavorite: true });
  const toggleFavorite = useToggleFavorite();
  const queryClient = useQueryClient();

  const handleToggleFavorite = async (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    try {
      await toggleFavorite.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListCharactersQueryKey({ isFavorite: true }) });
      toast.success("Favorites updated");
    } catch (error) {
      toast.error("Failed to update favorites");
    }
  };

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-6xl mx-auto space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <Heart className="w-8 h-8 text-destructive fill-destructive" />
          Your Favorites
        </h1>
        <p className="text-muted-foreground">The characters you care about most.</p>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-64 w-full rounded-xl" />
          ))}
        </div>
      ) : characters?.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-xl border border-card-border">
          <Heart className="w-12 h-12 text-muted mx-auto mb-4" />
          <h2 className="text-xl font-medium text-card-foreground">No favorites yet</h2>
          <p className="text-muted-foreground mt-2">Start exploring to find characters you love.</p>
          <Link href="/">
            <Button className="mt-6">Discover Characters</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {characters?.map(character => (
            <Link key={character.id} href={`/characters/${character.id}`}>
              <div className="group relative rounded-xl bg-card border border-card-border overflow-hidden cursor-pointer transition-all hover:border-primary/50 hover:shadow-[0_0_30px_-5px_rgba(147,51,234,0.2)]">
                <div className="absolute top-4 right-4 z-10">
                  <Button 
                    variant="secondary" 
                    size="icon" 
                    className="rounded-full bg-black/40 hover:bg-black/60 border-none text-destructive hover:text-destructive"
                    onClick={(e) => handleToggleFavorite(e, character.id)}
                  >
                    <Heart className="w-4 h-4 fill-destructive" />
                  </Button>
                </div>
                <div className="aspect-video w-full bg-muted relative overflow-hidden">
                  {character.avatarUrl ? (
                    <img src={character.avatarUrl} alt={character.name} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary text-4xl font-bold">
                      {character.name.charAt(0)}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <h3 className="text-xl font-bold text-white">{character.name}</h3>
                    <p className="text-sm text-white/70 line-clamp-1">{character.category}</p>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                    {character.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MessageSquare className="w-3 h-3" />
                      {character.interactionCount}
                    </div>
                    <Button variant="ghost" size="sm" className="h-8">Start Chat</Button>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
