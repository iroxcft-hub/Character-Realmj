import { useListFeaturedCharacters, useListCategories, useGetCharacterStats } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: featuredCharacters, isLoading: isLoadingFeatured } = useListFeaturedCharacters();
  const { data: stats } = useGetCharacterStats();

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-6xl mx-auto space-y-12">
      <header className="space-y-4 pt-8">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
          Discover <span className="text-primary">Companions</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          Dive into immersive roleplay and deep conversations with AI characters that feel truly alive.
        </p>
        
        <div className="relative max-w-md mt-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input 
            placeholder="Search characters..." 
            className="pl-10 h-12 bg-card border-card-border"
          />
        </div>
      </header>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-card border border-card-border">
            <div className="text-2xl font-bold text-primary">{stats.totalCharacters}</div>
            <div className="text-sm text-muted-foreground">Characters</div>
          </div>
          <div className="p-4 rounded-xl bg-card border border-card-border">
            <div className="text-2xl font-bold text-primary">{stats.totalConversations}</div>
            <div className="text-sm text-muted-foreground">Conversations</div>
          </div>
          <div className="p-4 rounded-xl bg-card border border-card-border">
            <div className="text-2xl font-bold text-primary">{stats.totalMessages}</div>
            <div className="text-sm text-muted-foreground">Messages Sent</div>
          </div>
        </div>
      )}

      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Featured Characters</h2>
        </div>
        
        {isLoadingFeatured ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-64 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCharacters?.map(character => (
              <Link key={character.id} href={`/characters/${character.id}`}>
                <div className="group relative rounded-xl bg-card border border-card-border overflow-hidden cursor-pointer transition-all hover:border-primary/50 hover:shadow-[0_0_30px_-5px_rgba(147,51,234,0.2)]">
                  <div className="aspect-video w-full bg-muted relative overflow-hidden">
                    {character.avatarUrl ? (
                      <img src={character.avatarUrl} alt={character.name} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary text-4xl font-bold">
                        {character.name.charAt(0)}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <h3 className="text-xl font-bold text-white">{character.name}</h3>
                      <p className="text-sm text-white/70 line-clamp-1">{character.category}</p>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                      {character.description}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {character.tags.slice(0, 3).map(tag => (
                        <span key={tag} className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
