import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRoute, useLocation } from "wouter";
import { useGetCharacter, useCreateCharacter, useUpdateCharacter, useListCategories } from "@workspace/api-client-react";
import { useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  category: z.string().min(1, "Please select a category"),
  avatarUrl: z.string().url().optional().or(z.literal("")),
  personality: z.string().min(10, "Personality must be at least 10 characters"),
  relationshipStatus: z.string().optional(),
  backstory: z.string().optional(),
  scenario: z.string().optional(),
  greetingMessage: z.string().min(10, "Greeting message must be at least 10 characters"),
  exampleDialogues: z.string().optional(),
  tags: z.string(), // We'll parse this to string[] before submitting
  isPublic: z.boolean().default(true),
});

type FormValues = z.infer<typeof formSchema>;

export default function CharacterForm() {
  const [, params] = useRoute("/characters/:id/edit");
  const [, setLocation] = useLocation();
  const isEdit = !!params?.id;
  const id = isEdit ? parseInt(params.id!) : 0;

  const { data: character, isLoading: isLoadingCharacter } = useGetCharacter(id, {
    query: { enabled: isEdit }
  });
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
      personality: "",
      relationshipStatus: "",
      backstory: "",
      scenario: "",
      greetingMessage: "Hello! I'm ready to chat.",
      exampleDialogues: "",
      tags: "",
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
        personality: character.personality,
        relationshipStatus: character.relationshipStatus || "",
        backstory: character.backstory || "",
        scenario: character.scenario || "",
        greetingMessage: character.greetingMessage,
        exampleDialogues: character.exampleDialogues || "",
        tags: character.tags.join(", "),
        isPublic: character.isPublic,
      });
    }
  }, [character, isEdit, form]);

  const onSubmit = async (data: FormValues) => {
    const payload = {
      ...data,
      tags: data.tags.split(",").map(t => t.trim()).filter(Boolean),
    };

    try {
      if (isEdit) {
        await updateCharacter.mutateAsync({ id, data: payload });
        toast.success("Character updated");
        setLocation(`/characters/${id}`);
      } else {
        const result = await createCharacter.mutateAsync({ data: payload });
        toast.success("Character created");
        setLocation(`/characters/${result.id}`);
      }
    } catch (error) {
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
          Breathe life into your AI companion. Give them a soul, a history, and a voice.
        </p>
      </header>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-12">
          
          {/* Basic Info */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-primary">1. Basic Identity</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Character Name</FormLabel>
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
                      <FormLabel>Category</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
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
                      <FormControl><Input placeholder="Avatar Image URL (HTTPS)" className="text-center" {...field} /></FormControl>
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
                  <FormLabel>Short Description</FormLabel>
                  <FormControl>
                    <Input placeholder="A brooding rogue with a heart of gold..." {...field} />
                  </FormControl>
                  <FormDescription>Appears on the character card.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="tags"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tags (Comma separated)</FormLabel>
                  <FormControl>
                    <Input placeholder="fantasy, romance, adventure" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Personality */}
          <div className="space-y-6 pt-6 border-t border-border">
            <h2 className="text-xl font-semibold text-primary">2. Core Being</h2>
            
            <FormField
              control={form.control}
              name="personality"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Personality Profile</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe how they act, think, and speak. Are they sarcastic? Warm? Defensive? What are their core values?" 
                      className="min-h-[150px] resize-y"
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
                  <FormLabel>Relationship Status to User (Optional)</FormLabel>
                  <FormControl><Input placeholder="Strangers, Enemies, Lovers, Mentor..." {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Story */}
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
                      placeholder="Where did they come from? What formed them into who they are today?" 
                      className="min-h-[150px] resize-y"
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
                      placeholder="The immediate context of the chat. E.g., 'You both are trapped in a cave during a snowstorm...'" 
                      className="min-h-[100px] resize-y"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>Sets the stage for the roleplay.</FormDescription>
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
                  <FormLabel>First Message</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="*He looks up as you enter the tavern* Well, well. What brings you to this part of town?" 
                      className="min-h-[100px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>The very first thing the character says to start the conversation.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="exampleDialogues"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Example Dialogue (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="User: How do you feel about magic?
Char: *scoffs* Magic is a crutch for those too weak to lift a sword." 
                      className="min-h-[150px] font-mono text-sm"
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>Helps the AI understand the character's specific speech patterns.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Settings */}
          <div className="space-y-6 pt-6 border-t border-border pb-10">
            <h2 className="text-xl font-semibold text-primary">5. Settings</h2>
            
            <FormField
              control={form.control}
              name="isPublic"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 bg-card">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Public Character</FormLabel>
                    <FormDescription>
                      Allow other users to discover and chat with this character.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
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
              {isEdit ? "Save Changes" : "Forge Character"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
