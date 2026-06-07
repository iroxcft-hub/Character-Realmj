import { useListConversations, useDeleteConversation, getListConversationsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { MessageSquare, Clock, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Conversations() {
  const { data: conversations, isLoading } = useListConversations();
  const deleteConversation = useDeleteConversation();
  const queryClient = useQueryClient();

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    if (!confirm("Are you sure you want to delete this conversation?")) return;
    
    try {
      await deleteConversation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      toast.success("Conversation deleted");
    } catch (error) {
      toast.error("Failed to delete conversation");
    }
  };

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <MessageSquare className="w-8 h-8 text-primary" />
          Active Conversations
        </h1>
        <p className="text-muted-foreground">Continue where you left off.</p>
      </header>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : conversations?.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-xl border border-card-border">
          <MessageSquare className="w-12 h-12 text-muted mx-auto mb-4" />
          <h2 className="text-xl font-medium text-card-foreground">No conversations yet</h2>
          <p className="text-muted-foreground mt-2">Find a character and start chatting.</p>
          <Link href="/">
            <Button className="mt-6">Discover Characters</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {conversations?.map(conversation => (
            <Link key={conversation.id} href={`/chat/${conversation.id}`}>
              <div className="group flex items-center gap-4 p-4 rounded-xl bg-card border border-card-border hover:border-primary/50 transition-colors cursor-pointer relative overflow-hidden">
                <Avatar className="w-16 h-16 border-2 border-background">
                  <AvatarImage src={conversation.character?.avatarUrl || undefined} />
                  <AvatarFallback className="bg-primary/20 text-primary text-xl">
                    {conversation.character?.name?.charAt(0) || "C"}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-foreground truncate">
                    {conversation.character?.name}
                  </h3>
                  <p className="text-sm text-muted-foreground truncate">
                    {conversation.title || "New Conversation"}
                  </p>
                  
                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />
                      {conversation.messageCount} messages
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(new Date(conversation.updatedAt), { addSuffix: true })}
                    </span>
                    {conversation.mood && (
                      <span className="px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground text-[10px] uppercase font-medium tracking-wider">
                        {conversation.mood}
                      </span>
                    )}
                  </div>
                </div>

                <div className="opacity-0 group-hover:opacity-100 transition-opacity pr-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={(e) => handleDelete(e, conversation.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
