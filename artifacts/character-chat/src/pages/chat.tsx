import { useGetConversation, useListConversations, useListMessages, useListMemories } from "@workspace/api-client-react";
import { useRoute, Link } from "wouter";
import { useState, useEffect, useRef } from "react";
import { Send, RefreshCw, ChevronLeft, Menu, Brain, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { Markdown } from "@/components/markdown";

export default function Chat() {
  const [, params] = useRoute("/chat/:conversationId");
  const conversationId = parseInt(params?.conversationId || "0");
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: conversation, isLoading: isLoadingConv } = useGetConversation(conversationId, {
    query: { enabled: !!conversationId }
  });
  
  const { data: allConversations } = useListConversations();
  
  const { data: messages, isLoading: isLoadingMsgs } = useListMessages(conversationId, {
    query: { enabled: !!conversationId }
  });

  const { data: memories } = useListMemories(conversationId, {
    query: { enabled: !!conversationId }
  });

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;
    
    const userContent = input.trim();
    setInput("");
    setIsStreaming(true);
    setStreamingContent("");

    // Optimistically add user message to cache
    queryClient.setQueryData(
      [`/api/conversations/${conversationId}/messages`],
      (old: any) => old ? [...old, { id: Date.now(), role: "user", content: userContent, createdAt: new Date().toISOString() }] : old
    );

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: userContent }),
      });
      
      if (!response.body) throw new Error("No response body");
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                setStreamingContent(prev => prev + data.content);
              }
              if (data.done) {
                setIsStreaming(false);
                setStreamingContent("");
                // Refetch messages to get the real saved messages
                queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}/messages`] });
                queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}/memories`] });
                queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}`] });
              }
            } catch (e) {
              console.error("SSE parse error", e);
            }
          }
        }
      }
    } catch (error) {
      console.error("Chat error", error);
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (isLoadingConv) return <div className="h-screen flex items-center justify-center"><Skeleton className="w-1/2 h-64" /></div>;
  if (!conversation) return <div className="p-10 text-center">Conversation not found</div>;

  const character = conversation.character;

  const ChatSidebar = () => (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border w-full md:w-72 flex-shrink-0">
      <div className="p-4 border-b border-sidebar-border">
        <Link href={`/characters/${character.id}`}>
          <div className="flex items-center gap-3 group cursor-pointer">
            <Avatar className="w-12 h-12 border border-border group-hover:border-primary transition-colors">
              <AvatarImage src={character.avatarUrl || undefined} className="object-cover" />
              <AvatarFallback>{character.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold text-sidebar-foreground group-hover:text-primary transition-colors">{character.name}</h3>
              <p className="text-xs text-sidebar-foreground/70 uppercase tracking-wider">{character.category}</p>
            </div>
          </div>
        </Link>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Memories */}
          {memories && memories.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-sidebar-foreground/50 uppercase flex items-center gap-2">
                <Brain className="w-3 h-3" /> Core Memories
              </h4>
              <div className="space-y-2">
                {memories.map(m => (
                  <div key={m.id} className="text-xs p-2 rounded bg-sidebar-accent text-sidebar-accent-foreground border border-sidebar-border/50">
                    {m.content}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Scenario / Backstory quick ref */}
          {character.scenario && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-sidebar-foreground/50 uppercase flex items-center gap-2">
                <BookOpen className="w-3 h-3" /> Context
              </h4>
              <div className="text-xs italic text-sidebar-foreground/80 leading-relaxed">
                {character.scenario}
              </div>
            </div>
          )}

          {/* Other conversations */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-sidebar-foreground/50 uppercase">Recent Chats</h4>
            <div className="space-y-1">
              {allConversations?.filter(c => c.characterId === character.id).map(c => (
                <Link key={c.id} href={`/chat/${c.id}`}>
                  <div className={cn(
                    "text-sm p-2 rounded cursor-pointer truncate",
                    c.id === conversationId ? "bg-primary/20 text-primary font-medium" : "hover:bg-sidebar-accent text-sidebar-foreground/80"
                  )}>
                    {c.title || "Conversation"}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Mobile Sidebar Toggle */}
      <div className="md:hidden absolute top-4 left-4 z-50">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="bg-background/80 backdrop-blur-md">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-80">
            <ChatSidebar />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <ChatSidebar />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative h-full max-w-4xl mx-auto w-full border-x border-border/30 bg-card/30">
        
        {/* Chat Header */}
        <header className="h-16 border-b border-border flex items-center justify-between px-6 bg-background/80 backdrop-blur-md sticky top-0 z-10 ml-12 md:ml-0">
          <div className="flex items-center gap-3">
            <div className="font-semibold">{conversation.title || `Chat with ${character.name}`}</div>
            {conversation.mood && (
              <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-wider bg-primary/20 text-primary border-primary/30">
                {conversation.mood}
              </Badge>
            )}
          </div>
        </header>

        {/* Message List */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scroll-smooth">
          {isLoadingMsgs ? (
            <div className="space-y-4">
              <Skeleton className="w-3/4 h-24 rounded-2xl rounded-tl-sm" />
              <Skeleton className="w-2/3 h-16 rounded-2xl rounded-tr-sm ml-auto" />
            </div>
          ) : (
            <>
              {messages?.map((msg, i) => {
                const isUser = msg.role === "user";
                const isSystem = msg.role === "system";
                if (isSystem) return null; // Don't show system prompts

                return (
                  <div key={msg.id || i} className={cn("flex gap-4 max-w-[85%]", isUser ? "ml-auto flex-row-reverse" : "mr-auto")}>
                    {!isUser && (
                      <Avatar className="w-10 h-10 border border-border shrink-0 mt-1">
                        <AvatarImage src={character.avatarUrl || undefined} className="object-cover" />
                        <AvatarFallback>{character.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                    )}
                    <div className={cn(
                      "px-5 py-3 rounded-2xl text-[15px] leading-relaxed",
                      isUser 
                        ? "bg-primary text-primary-foreground rounded-tr-sm" 
                        : "bg-card border border-card-border text-card-foreground rounded-tl-sm shadow-sm"
                    )}>
                      {isUser ? (
                        <div className="whitespace-pre-wrap">{msg.content}</div>
                      ) : (
                        <Markdown content={msg.content} />
                      )}
                    </div>
                  </div>
                );
              })}
              
              {/* Streaming Message */}
              {isStreaming && streamingContent && (
                <div className="flex gap-4 max-w-[85%] mr-auto">
                  <Avatar className="w-10 h-10 border border-border shrink-0 mt-1">
                    <AvatarImage src={character.avatarUrl || undefined} className="object-cover" />
                    <AvatarFallback>{character.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="px-5 py-3 rounded-2xl text-[15px] leading-relaxed bg-card border border-card-border text-card-foreground rounded-tl-sm shadow-sm">
                    <Markdown content={streamingContent} />
                    <span className="inline-block w-2 h-4 ml-1 bg-primary animate-pulse align-middle" />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-background/80 backdrop-blur-md border-t border-border">
          <div className="relative flex items-end gap-2 bg-card border border-input rounded-2xl p-2 focus-within:ring-1 focus-within:ring-ring focus-within:border-ring transition-shadow shadow-sm">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Reply to ${character.name}...`}
              className="min-h-[44px] max-h-[200px] resize-none border-0 focus-visible:ring-0 shadow-none bg-transparent py-3 px-2"
              disabled={isStreaming}
            />
            <div className="flex shrink-0 gap-1 pb-1">
              <Button 
                size="icon" 
                variant="ghost" 
                className="h-10 w-10 text-muted-foreground hover:text-primary rounded-xl"
                disabled={isStreaming || !messages?.length}
                title="Regenerate last response"
              >
                <RefreshCw className={cn("w-5 h-5", isStreaming && "animate-spin")} />
              </Button>
              <Button 
                size="icon" 
                className="h-10 w-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={handleSend}
                disabled={!input.trim() || isStreaming}
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
          </div>
          <div className="text-center mt-2">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">
              *Actions* • [Thoughts] • "Dialogue"
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
