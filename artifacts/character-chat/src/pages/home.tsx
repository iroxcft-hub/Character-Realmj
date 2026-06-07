import { useListFeaturedCharacters, useListCategories, useGetCharacterStats, useListCharacters, getListCharactersQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Search, Tag, TrendingUp, Star, Grid3X3 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const debouncedSearch = useDebounce(searchQuery, 300);

  const { data: featuredCharacters, isLoading: isLoadingFeatured } = useListFeaturedCharacters();
  const { data: stats } = useGetCharacterStats();
  const { data: categories } = useListCategories();

  const isFiltering = !!(debouncedSearch || selectedCategory || selectedTag);

  const filterParams = {
    search: debouncedSearch || undefined,
    category: selectedCategory || undefined,
    tag: selectedTag || undefined,
  };

  const { data: filteredCharacters, isLoading: isLoadingFiltered } = useListCharacters(
    filterParams,
    { query: { enabled: isFiltering, queryKey: getListCharactersQueryKey(filterParams) } }
  );

  const displayCharacters = isFiltering ? filteredCharacters : featuredCharacters;
  const isLoading = isFiltering ? isLoadingFiltered : isLoadingFeatured;

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory(null);
    setSelectedTag(null);
  };

  const popularTags = [
    "Romance", "Fantasy", "Adventure", "Mystery", "Tsundere", 
    "Vampire", "Mentor", "Villain", "Sci-Fi", "Historical"
  ];

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-6xl mx-auto space-y-10">
      <header className="space-y-4 pt-6">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
          Discover <span className="text-primary">Companions</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          Dive into immersive roleplay and deep conversations with AI characters that feel truly alive.
        </p>

        <div className="relative max-w-md mt-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search characters by name, personality, tags..."
            className="pl-10 h-12 bg-card border-card-border"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              ×
            </button>
          )}
        </div>
      </header>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { value: stats.totalCharacters, label: "Characters" },
            { value: stats.totalConversations, label: "Conversations" },
            { value: stats.totalMessages, label: "Messages" },
            { value: stats.categories, label: "Categories" },
          ].map(item => (
            <div key={item.label} className="p-4 rounded-xl bg-card border border-card-border">
              <div className="text-2xl font-bold text-primary">{item.value.toLocaleString()}</div>
              <div className="text-sm text-muted-foreground">{item.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Categories */}
      {categories && categories.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Grid3X3 className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Categories</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory(null)}
              className={cn(
                "px-3 py-1.5 rounded-full text-sm border transition-colors",
                !selectedCategory
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
              )}
            >
              All
            </button>
            {categories.map(cat => (
              <button
                key={cat.slug}
                onClick={() => setSelectedCategory(selectedCategory === cat.name ? null : cat.name)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-sm border transition-colors",
                  selectedCategory === cat.name
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                )}
              >
                {cat.name} <span className="opacity-60">({cat.characterCount})</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Tag Filter */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Popular Tags</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {popularTags.map(tag => (
            <button
              key={tag}
              onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
              className={cn(
                "px-3 py-1 rounded-full text-xs border transition-colors",
                selectedTag === tag
                  ? "bg-primary/20 text-primary border-primary/50"
                  : "bg-card border-border text-muted-foreground hover:border-primary/30 hover:text-foreground"
              )}
            >
              #{tag}
            </button>
          ))}
        </div>
      </section>

      {/* Active Filters */}
      {isFiltering && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-muted-foreground">Filtering:</span>
          {debouncedSearch && <Badge variant="secondary">Search: "{debouncedSearch}"</Badge>}
          {selectedCategory && <Badge variant="secondary">Category: {selectedCategory}</Badge>}
          {selectedTag && <Badge variant="secondary">Tag: #{selectedTag}</Badge>}
          <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-foreground underline">Clear all</button>
        </div>
      )}

      {/* Characters Grid */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          {isFiltering ? (
            <Search className="w-5 h-5 text-muted-foreground" />
          ) : (
            <TrendingUp className="w-5 h-5 text-muted-foreground" />
          )}
          <h2 className="text-2xl font-bold">
            {isFiltering ? `Results ${filteredCharacters ? `(${filteredCharacters.length})` : ""}` : "Featured Characters"}
          </h2>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-64 w-full rounded-xl" />
            ))}
          </div>
        ) : displayCharacters && displayCharacters.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayCharacters.map(character => (
              <Link key={character.id} href={`/characters/${character.id}`}>
                <div className="group relative rounded-xl bg-card border border-card-border overflow-hidden cursor-pointer transition-all hover:border-primary/50 hover:shadow-[0_0_30px_-5px_rgba(147,51,234,0.2)]">
                  <div className="aspect-video w-full bg-muted relative overflow-hidden">
                    {character.coverImageUrl || character.avatarUrl ? (
                      <img
                        src={character.coverImageUrl || character.avatarUrl || ""}
                        alt={character.name}
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      />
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
                    {character.isFavorite && (
                      <div className="absolute top-3 right-3">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                      {character.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {character.tags.slice(0, 4).map(tag => (
                        <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                          {tag}
                        </span>
                      ))}
                      {character.tags.length > 4 && (
                        <span className="text-xs text-muted-foreground">+{character.tags.length - 4}</span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-muted-foreground">
            <Search className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">No characters found</p>
            <p className="text-sm mt-1">Try different search terms or filters</p>
            {isFiltering && (
              <button onClick={clearFilters} className="mt-4 text-primary hover:underline text-sm">
                Clear all filters
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
