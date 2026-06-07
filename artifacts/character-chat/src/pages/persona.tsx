import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useGetPersona, useUpsertPersona } from "@workspace/api-client-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { UserCircle, Info } from "lucide-react";

const formSchema = z.object({
  name: z.string().optional(),
  age: z.string().optional(),
  gender: z.string().optional(),
  hairColor: z.string().optional(),
  eyeColor: z.string().optional(),
  skinTone: z.string().optional(),
  height: z.string().optional(),
  likes: z.string().optional(),
  dislikes: z.string().optional(),
  hobbies: z.string().optional(),
  personality: z.string().optional(),
  avatarUrl: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function PersonaPage() {
  const { data: persona, isLoading } = useGetPersona();
  const upsertPersona = useUpsertPersona();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "", age: "", gender: "", hairColor: "", eyeColor: "",
      skinTone: "", height: "", likes: "", dislikes: "", hobbies: "",
      personality: "", avatarUrl: "",
    }
  });

  useEffect(() => {
    if (persona) {
      form.reset({
        name: persona.name || "",
        age: persona.age || "",
        gender: persona.gender || "",
        hairColor: persona.hairColor || "",
        eyeColor: persona.eyeColor || "",
        skinTone: persona.skinTone || "",
        height: persona.height || "",
        likes: persona.likes || "",
        dislikes: persona.dislikes || "",
        hobbies: persona.hobbies || "",
        personality: persona.personality || "",
        avatarUrl: persona.avatarUrl || "",
      });
    }
  }, [persona, form]);

  const onSubmit = async (data: FormValues) => {
    try {
      const payload: Record<string, string | undefined> = {};
      Object.entries(data).forEach(([k, v]) => {
        payload[k] = v || undefined;
      });
      await upsertPersona.mutateAsync({ data: payload });
      toast.success("Persona saved! Characters will now know about you.");
    } catch {
      toast.error("Failed to save persona");
    }
  };

  const avatarUrl = form.watch("avatarUrl");
  const name = form.watch("name");

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 md:p-10 max-w-3xl mx-auto space-y-6">
        <Skeleton className="h-16 w-1/2" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-3xl mx-auto space-y-8">
      <header className="space-y-3 border-b border-border pb-6">
        <div className="flex items-center gap-3">
          <UserCircle className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">My Persona</h1>
        </div>
        <p className="text-muted-foreground">
          Tell the characters who they're talking to. This information is injected into every conversation so characters can personalize their responses to you.
        </p>
        <div className="flex items-start gap-2 p-3 rounded-lg bg-primary/10 border border-primary/20 text-sm text-primary">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          <span>All fields are optional. Leave blank anything you don't want to share. Characters will only use the information you provide.</span>
        </div>
      </header>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">

          {/* Avatar */}
          <div className="flex items-center gap-6">
            <Avatar className="w-24 h-24 border-4 border-background shadow-lg shrink-0">
              <AvatarImage src={avatarUrl} className="object-cover" />
              <AvatarFallback className="bg-primary/20 text-primary text-3xl font-bold">
                {name ? name.charAt(0).toUpperCase() : "?"}
              </AvatarFallback>
            </Avatar>
            <FormField
              control={form.control}
              name="avatarUrl"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormLabel>Avatar URL (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="https://..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Basic Info */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-primary border-b border-border pb-2">About You</h2>
            
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Name</FormLabel>
                  <FormControl><Input placeholder="What should characters call you?" {...field} /></FormControl>
                  <FormDescription>Characters will address you by this name.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="age"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Age</FormLabel>
                    <FormControl><Input placeholder="e.g. 25" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Gender</FormLabel>
                    <FormControl><Input placeholder="e.g. Female, Male, Non-binary" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="height"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Height</FormLabel>
                    <FormControl><Input placeholder="e.g. 170cm, 5'7'" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Appearance */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-primary border-b border-border pb-2">Appearance</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="hairColor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hair Color</FormLabel>
                    <FormControl><Input placeholder="e.g. Black, Blonde, Silver" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="eyeColor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Eye Color</FormLabel>
                    <FormControl><Input placeholder="e.g. Brown, Blue, Green" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="skinTone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Skin Tone</FormLabel>
                    <FormControl><Input placeholder="e.g. Fair, Tan, Dark" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Personality & Interests */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-primary border-b border-border pb-2">Personality & Interests</h2>
            
            <FormField
              control={form.control}
              name="personality"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Personality</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe yourself. Are you shy or outgoing? Optimistic or realistic? Adventurous or cautious? This shapes how characters relate to you."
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
              name="hobbies"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hobbies</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="What do you enjoy doing? Reading, gaming, cooking, hiking..."
                      className="min-h-[80px] resize-y"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="likes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Things You Like</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="What do you love or enjoy?"
                        className="min-h-[80px] resize-y"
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
                    <FormLabel>Things You Dislike</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="What do you dislike or avoid?"
                        className="min-h-[80px] resize-y"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          <div className="sticky bottom-0 p-4 bg-background/80 backdrop-blur-md border-t border-border -mx-6 md:-mx-10 px-6 md:px-10">
            <Button type="submit" className="w-full" disabled={upsertPersona.isPending}>
              {upsertPersona.isPending ? "Saving..." : "Save Persona"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
