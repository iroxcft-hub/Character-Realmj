import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRoute, useLocation } from "wouter";
import { useGetCharacter, useCreateCharacter, useUpdateCharacter, useListCategories } from "@workspace/api-client-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { X, Plus, ChevronDown, ChevronUp } from "lucide-react";

const PRESET_TAGS = [
  "Tsundere", "Yandere", "Kuudere", "Dandere", "Deredere",
  "Vampire", "Werewolf", "Elf", "Dragon", "Witch", "Angel", "Demon",
  "Fantasy", "Romance", "Adventure", "Mystery", "Horror", "Comedy",
  "Mentor", "Rival", "Friend", "Villain", "Hero",
  "Shy", "Confident", "Playful", "Serious", "Mysterious", "Protective",
  "Ancient", "Modern", "Historical", "Sci-Fi", "Magic",
];

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  category: z.string().min(1, "Please select a category"),
  avatarUrl: z.string().optional().or(z.literal("")),
  coverImageUrl: z.string().optional().or(z.literal("")),
  personality: z.string().min(10, "Personality must be at least 10 characters"),
  relationshipStatus: z.string().optional(),
  backstory: z.string().optional(),
  scenario: z.string().optional(),
  greetingMessage: z.string().min(5, "Greeting message must be at least 5 characters"),
  exampleDialogues: z.string().optional(),
  likes: z.string().optional(),
  dislikes: z.string().optional(),
  fears: z.string().optional(),
  weaknesses: z.string().optional(),
  speechStyle: z.string().optional(),
  characterRules: z.string().optional(),
  lorebook: z.string().optional(),
  isPublic: z.boolean().default(true),
});

type FormValues = z.infer<typeof formSchema>;

export default function CharacterForm() {
  const [, params] = useRoute("/characters/:id/edit");
  const [, setLocation] = useLocation();
  const isEdit = !!params?.id;
  const id = isEdit ? parseInt(params.id!) : 0;
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [showPresetTags, setShowPresetTags] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const { data: character, isLoading: isLoadingCharacter } = useGetCharacter(id);
  const { data: categories } = useListCategories();
  
  const createCharacter = useCreateCharacter();
  const updateCharacter = useUpdateCharacter();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "",
      avatarUrl: "",
      coverImageUrl: "",
      personality: "",
      relationshipStatus: "",
      backstory: "",
      scenario: "",
      greetingMessage: "",
      exampleDialogues: "",
      likes: "",
      dislikes: "",
      fears: "",
      weaknesses: "",
      speechStyle: "",
      characterRules: "",
      lorebook: "",
      isPublic: true,
    }
  });

  useEffect(() => {
    if (isEdit && character) {
      form.reset({
        name: character.name,
        description: character.description,
        category: character.category,
        avatarUrl: character.avatarUrl || "",
        coverImageUrl: character.coverImageUrl || "",
        personality: character.personality,
        relationshipStatus: character.relationshipStatus || "",
        backstory: character.backstory || "",
        scenario: character.scenario || "",
        greetingMessage: character.greetingMessage,
        exampleDialogues: character.exampleDialogues || "",
        likes: character.likes || "",
        dislikes: character.dislikes || "",
        fears: character.fears || "",
        weaknesses: character.weaknesses || "",
        speechStyle: character.speechStyle || "",
        characterRules: character.characterRules || "",
        lorebook: character.lorebook || "",
        isPublic: character.isPublic,
      });
      setTags(character.tags || []);
    }
  }, [character, isEdit, form]);

  const addTag = (tag: string) => {
    const trimmed = tag.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags(prev => [...prev, trimmed]);
    }
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    setTags(prev => prev.filter(t => t !== tag));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(tagInput);
    }
  };

  const onSubmit = async (data: FormValues) => {
    const payload = {
      ...data,
      tags,
      avatarUrl: data.avatarUrl || undefined,
      coverImageUrl: data.coverImageUrl || undefined,
    };

    try {
      if (isEdit) {
        await updateCharacter.mutateAsync({ id, data: payload });
        toast.success("Character updated successfully");
        setLocation(`/characters/${id}`);
      } else {
        const result = await createCharacter.mutateAsync({ data: payload });
        toast.success("Character created successfully");
        setLocation(`/characters/${result.id}`);
      }
    } catch {
      toast.error(isEdit ? "Failed to update character" : "Failed to create character");
    }
  };

  if (isEdit && isLoadingCharacter) {
    return <div className="p-10"><Skeleton className="h-96 w-full" /></div>;
  }

  const avatarUrl = form.watch("avatarUrl");
  const name = form.watch("name");

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="text-3xl font-bold tracking-tight">
          {isEdit ? "Edit Character" : "Create Character"}
        </h1>
        <p className="text-muted-foreground">
          Breathe life into your AI companion. Every field shapes how they think, speak, and act.
        </p>
      </header>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-12">
          
          {/* Basic Identity */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-primary">1. Basic Identity</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Character Name *</FormLabel>
                      <FormControl><Input placeholder="e.g. Alistair, The Wanderer" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories?.map(c => (
                            <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex flex-col items-center justify-center space-y-4 p-6 border border-dashed rounded-xl border-border bg-card/50">
                <Avatar className="w-32 h-32 border-4 border-background shadow-lg">
                  <AvatarImage src={avatarUrl} className="object-cover" />
                  <AvatarFallback className="bg-primary/20 text-primary text-4xl font-bold">
                    {name ? name.charAt(0) : "?"}
                  </AvatarFallback>
                </Avatar>
                <FormField
                  control={form.control}
                  name="avatarUrl"
                  render={({ field }) => (
                    <FormItem className="w-full text-center">
                      <FormLabel>Avatar URL</FormLabel>
                      <FormControl><Input placeholder="https://..." className="text-center" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="coverImageUrl"
                  render={({ field }) => (
                    <FormItem className="w-full text-center">
                      <FormLabel>Cover Image URL</FormLabel>
                      <FormControl><Input placeholder="https://..." className="text-center" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description *</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="A brooding rogue with a heart of gold who lost everything in the war..." 
                      className="min-h-[100px] resize-y"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>Appears on the character card. Can be as long as needed.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Tags */}
            <div className="space-y-3">
              <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">Tags</label>
              <div className="flex flex-wrap gap-2 min-h-[36px] p-2 border rounded-md bg-card">
                {tags.map(tag => (
                  <Badge key={tag} variant="secondary" className="gap-1 pl-2 pr-1">
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)} className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
                <input
                  type="text"
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  onBlur={() => { if (tagInput.trim()) addTag(tagInput); }}
                  placeholder={tags.length === 0 ? "Type a tag and press Enter..." : "Add more..."}
                  className="flex-1 min-w-[120px] bg-transparent outline-none text-sm placeholder:text-muted-foreground"
                />
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowPresetTags(p => !p)} className="gap-1 text-xs">
                {showPresetTags ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                {showPresetTags ? "Hide" : "Browse"} preset tags
              </Button>
              {showPresetTags && (
                <div className="flex flex-wrap gap-2 p-3 border rounded-md bg-muted/30">
                  {PRESET_TAGS.map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => addTag(tag)}
                      disabled={tags.includes(tag)}
                      className="text-xs px-2 py-1 rounded-full border border-border bg-card hover:border-primary hover:text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Plus className="w-2.5 h-2.5 inline mr-1" />
                      {tag}
                    </button>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted-foreground">Tags shape both searchability and character behavior. (e.g. "Tsundere" makes the AI act tsundere)</p>
            </div>
          </div>

          {/* Personality */}
          <div className="space-y-6 pt-6 border-t border-border">
            <h2 className="text-xl font-semibold text-primary">2. Core Personality</h2>
            
            <FormField
              control={form.control}
              name="personality"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Personality Profile *</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe how they act, think, and feel. Are they sarcastic? Warm? Defensive? Cold? What drives them? What are their core values and inner conflicts?" 
                      className="min-h-[200px] resize-y"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>The most important field. Shapes every response the AI generates. No length limit.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="likes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Likes & Interests</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="What does this character love? What lights them up?" 
                        className="min-h-[100px] resize-y"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dislikes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dislikes & Pet Peeves</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="What annoys, upsets, or disgusts this character?" 
                        className="min-h-[100px] resize-y"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="fears"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fears</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="What terrifies them? What keeps them up at night?" 
                        className="min-h-[100px] resize-y"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="weaknesses"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Weaknesses & Flaws</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="What are their character flaws? What are they bad at?" 
                        className="min-h-[100px] resize-y"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="speechStyle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Speech Style & Mannerisms</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="How do they speak? Do they use slang? Are they formal or casual? Do they have verbal tics? (e.g. 'speaks in short sentences, often trails off mid-thought, uses archaic vocabulary')" 
                      className="min-h-[100px] resize-y"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="relationshipStatus"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Relationship to User (Optional)</FormLabel>
                  <FormControl><Input placeholder="Strangers, Enemies, Old Friends, Rivals, Lovers..." {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Lore */}
          <div className="space-y-6 pt-6 border-t border-border">
            <h2 className="text-xl font-semibold text-primary">3. The Lore</h2>
            
            <FormField
              control={form.control}
              name="backstory"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Backstory</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Where did they come from? What shaped who they are? What events haunt them or drive them forward? No length limit." 
                      className="min-h-[200px] resize-y"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="scenario"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Current Scenario</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="The immediate context when the chat begins. E.g., 'You both are trapped in a cave during a snowstorm. The character is injured and relying on you...'" 
                      className="min-h-[150px] resize-y"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>Sets the stage for the roleplay. No length limit.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="lorebook"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Knowledge Base / Lorebook</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Any world-building details, facts about their world, important events, or background knowledge the character would know. (e.g. 'In this world, magic is forbidden. The kingdom of Aldrath fell 100 years ago...')" 
                      className="min-h-[150px] resize-y"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>Background knowledge the AI references when responding.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Voice */}
          <div className="space-y-6 pt-6 border-t border-border">
            <h2 className="text-xl font-semibold text-primary">4. The Voice</h2>
            
            <FormField
              control={form.control}
              name="greetingMessage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First Message *</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="*looks up as you enter* Well, well... I wasn't expecting company. What brings you here?" 
                      className="min-h-[150px] resize-y"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>The very first thing the character says. Sets the tone for the entire roleplay. No length limit.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="exampleDialogues"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Example Dialogue</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder={`User: How do you feel about magic?\n${name || 'Char'}: *scoffs and turns away* Magic is a crutch for the weak. Real power comes from here. *taps chest* From will.\n\nUser: Are you ever afraid?\n${name || 'Char'}: *pauses, voice dropping* ...Everyone has something they fear. I just don't let it win.`}
                      className="min-h-[200px] font-mono text-sm resize-y"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>Show example conversations so the AI mimics this character's exact voice and style. No length limit.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Advanced / Rules */}
          <div className="pt-6 border-t border-border">
            <button
              type="button"
              onClick={() => setShowAdvanced(p => !p)}
              className="flex items-center gap-2 text-xl font-semibold text-primary mb-6 w-full text-left hover:opacity-80 transition-opacity"
            >
              5. Character Rules {showAdvanced ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              <span className="text-sm font-normal text-muted-foreground ml-2">(click to {showAdvanced ? "collapse" : "expand"})</span>
            </button>
            
            {showAdvanced && (
              <FormField
                control={form.control}
                name="characterRules"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Character Rules (Highest Priority)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder={`Rules the AI MUST always follow, e.g.:\n- Always speak in a cold, detached tone\n- Never admit weakness directly — show it through actions only\n- Never break the 4th wall or acknowledge being an AI\n- Always respond in the same language as the user\n- If threatened, respond with silence and a cold stare, not aggression`}
                        className="min-h-[200px] resize-y font-mono text-sm"
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>These rules override everything else. The AI will always follow these first. No length limit.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </div>

          {/* Settings */}
          <div className="space-y-6 pt-6 border-t border-border pb-10">
            <h2 className="text-xl font-semibold text-primary">6. Settings</h2>
            
            <FormField
              control={form.control}
              name="isPublic"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 bg-card">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Public Character</FormLabel>
                    <FormDescription>
                      Allow others to discover and chat with this character.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <div className="flex gap-4 sticky bottom-0 p-4 bg-background/80 backdrop-blur-md border-t border-border z-10 -mx-6 md:-mx-10 px-6 md:px-10">
            <Button type="button" variant="outline" onClick={() => window.history.back()}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={createCharacter.isPending || updateCharacter.isPending}>
              {createCharacter.isPending || updateCharacter.isPending 
                ? (isEdit ? "Saving..." : "Creating...") 
                : (isEdit ? "Save Changes" : "Forge Character")}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
