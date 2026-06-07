import { useGetConversation, useListConversations, useListMessages, useListMemories, useUpdateChatMode, useResetConversation, useUpdateMemory, useDeleteMemory, usePinMemory, useCreateMemory } from "@workspace/api-client-react";
import { useRoute, Link } from "wouter";
import { useState, useEffect, useRef, useCallback } from "react";
import { Send, RefreshCw, ChevronLeft, Menu, Brain, BookOpen, Search, Download, RotateCcw, Copy, Pencil, Trash2, Pin, PinOff, Plus, X, Check, ChevronDown, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { Markdown } from "@/components/markdown";
import { toast } from "sonner";

const CHAT_MODES = [
  { value: "roleplay", label: "Roleplay", description: "Immersive RP with actions and thoughts" },
  { value: "normal", label: "Normal", description: "Casual conversation" },
  { value: "story", label: "Story", description: "Narrative story format" },
  { value: "long", label: "Long", description: "Detailed, elaborate responses" },
  { value: "short", label: "Short", description: "Brief, punchy responses" },
];

export default function Chat() {
  const [, params] = useRoute("/chat/:conversationId");
  const conversationId = parseInt(params?.conversationId || "0");
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [regeneratingId, setRegeneratingId] = useState<number | null>(null);
  const [newMemoryText, setNewMemoryText] = useState("");
  const [showAddMemory, setShowAddMemory] = useState(false);
  const [editingMemoryId, setEditingMemoryId] = useState<number | null>(null);
  const [editingMemoryText, setEditingMemoryText] = useState("");
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: conversation, isLoading: isLoadingConv } = useGetConversation(conversationId);
  const { data: allConversations } = useListConversations();
  const { data: messages, isLoading: isLoadingMsgs } = useListMessages(conversationId);
  const { data: memories } = useListMemories(conversationId);

  const updateChatMode = useUpdateChatMode();
  const resetConversation = useResetConversation();
  const updateMemory = useUpdateMemory();
  const deleteMemory = useDeleteMemory();
  const pinMemory = usePinMemory();
  const createMemory = useCreateMemory();

  useEffect(() => {
    if (scrollRef.current && !showSearch) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent, showSearch]);

  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}/messages`] });
    queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}/memories`] });
    queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}`] });
  }, [queryClient, conversationId]);

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;
    const userContent = input.trim();
    setInput("");
    setIsStreaming(true);
    setStreamingContent("");

    queryClient.setQueryData(
      [`/api/conversations/${conversationId}/messages`],
      (old: any) => old ? [...old, { id: Date.now(), role: "user", content: userContent, isPinned: false, isEdited: false, createdAt: new Date().toISOString() }] : old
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
              if (data.content) setStreamingContent(prev => prev + data.content);
              if (data.done) {
                setIsStreaming(false);
                setStreamingContent("");
                invalidateAll();
              }
            } catch { /* ignore */ }
          }
        }
      }
    } catch (error) {
      console.error("Chat error", error);
      setIsStreaming(false);
      setStreamingContent("");
      toast.error("Failed to send message");
    }
  };

  const handleRegenerate = async (msgId: number) => {
    if (isStreaming) return;
    setRegeneratingId(msgId);
    setIsStreaming(true);
    setStreamingContent("");

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/conversations/${conversationId}/messages/${msgId}/regenerate`, {
        method: 'POST',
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
              if (data.content) setStreamingContent(prev => prev + data.content);
              if (data.done) {
                setIsStreaming(false);
                setRegeneratingId(null);
                setStreamingContent("");
                invalidateAll();
              }
            } catch { /* ignore */ }
          }
        }
      }
    } catch (error) {
      console.error("Regenerate error", error);
      setIsStreaming(false);
      setRegeneratingId(null);
      setStreamingContent("");
      toast.error("Failed to regenerate response");
    }
  };

  const handleDeleteMessage = async (msgId: number) => {
    try {
      await fetch(`${import.meta.env.BASE_URL}api/conversations/${conversationId}/messages/${msgId}`, { method: 'DELETE' });
      queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}/messages`] });
      toast.success("Message deleted");
    } catch {
      toast.error("Failed to delete message");
    }
  };

  const handleEditMessage = async (msgId: number) => {
    if (!editingContent.trim()) return;
    try {
      await fetch(`${import.meta.env.BASE_URL}api/conversations/${conversationId}/messages/${msgId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editingContent }),
      });
      queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}/messages`] });
      setEditingMessageId(null);
      setEditingContent("");
      toast.success("Message updated");
    } catch {
      toast.error("Failed to edit message");
    }
  };

  const handlePinMessage = async (msgId: number) => {
    try {
      await fetch(`${import.meta.env.BASE_URL}api/conversations/${conversationId}/messages/${msgId}/pin`, { method: 'POST' });
      queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}/messages`] });
    } catch {
      toast.error("Failed to pin message");
    }
  };

  const handleCopyMessage = (content: string) => {
    navigator.clipboard.writeText(content).then(() => toast.success("Copied!")).catch(() => toast.error("Failed to copy"));
  };

  const handleChatModeChange = async (mode: string) => {
    try {
      await updateChatMode.mutateAsync({ id: conversationId, data: { chatMode: mode as any } });
      queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}`] });
      toast.success(`Switched to ${CHAT_MODES.find(m => m.value === mode)?.label} mode`);
    } catch {
      toast.error("Failed to change mode");
    }
  };

  const handleReset = async () => {
    if (!confirm("Reset this conversation? All messages will be deleted and the conversation will restart from the greeting.")) return;
    try {
      await resetConversation.mutateAsync({ id: conversationId });
      invalidateAll();
      toast.success("Conversation reset");
    } catch {
      toast.error("Failed to reset conversation");
    }
  };

  const handleExport = () => {
    if (!messages || !conversation) return;
    const character = conversation.character;
    const lines = [
      `# Chat with ${character.name}`,
      `Date: ${new Date().toLocaleDateString()}`,
      "",
      ...messages.map(m => {
        const role = m.role === "user" ? "You" : character.name;
        return `**${role}**: ${m.content}`;
      })
    ];
    const blob = new Blob([lines.join("\n\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chat-${character.name.replace(/\s+/g, "-")}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Chat exported");
  };

  const handleAddMemory = async () => {
    if (!newMemoryText.trim()) return;
    try {
      await createMemory.mutateAsync({ id: conversationId, data: { content: newMemoryText, importance: 7 } });
      queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}/memories`] });
      setNewMemoryText("");
      setShowAddMemory(false);
      toast.success("Memory added");
    } catch {
      toast.error("Failed to add memory");
    }
  };

  const handleDeleteMemory = async (memoryId: number) => {
    try {
      await deleteMemory.mutateAsync({ memoryId });
      queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}/memories`] });
    } catch {
      toast.error("Failed to delete memory");
    }
  };

  const handlePinMemory = async (memoryId: number) => {
    try {
      await pinMemory.mutateAsync({ memoryId });
      queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}/memories`] });
    } catch {
      toast.error("Failed to pin memory");
    }
  };

  const handleSaveMemoryEdit = async (memoryId: number) => {
    if (!editingMemoryText.trim()) return;
    try {
      await updateMemory.mutateAsync({ memoryId, data: { content: editingMemoryText } });
      queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}/memories`] });
      setEditingMemoryId(null);
      setEditingMemoryText("");
    } catch {
      toast.error("Failed to update memory");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const filteredMessages = messages?.filter(m => {
    if (!searchQuery.trim()) return true;
    return m.content.toLowerCase().includes(searchQuery.toLowerCase());
  });

  if (isLoadingConv) return <div className="h-screen flex items-center justify-center"><Skeleton className="w-1/2 h-64" /></div>;
  if (!conversation) return <div className="p-10 text-center">Conversation not found</div>;

  const character = conversation.character;
  const currentMode = CHAT_MODES.find(m => m.value === (conversation.chatMode || "roleplay")) || CHAT_MODES[0];
  const lastAssistantMsg = messages?.filter(m => m.role === "assistant").slice(-1)[0];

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
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-sidebar-foreground/50 uppercase flex items-center gap-2">
                <Brain className="w-3 h-3" /> Memories ({memories?.length || 0})
              </h4>
              <button
                onClick={() => setShowAddMemory(p => !p)}
                className="text-xs text-sidebar-foreground/50 hover:text-primary transition-colors"
                title="Add memory"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            
            {showAddMemory && (
              <div className="space-y-2">
                <Textarea
                  value={newMemoryText}
                  onChange={e => setNewMemoryText(e.target.value)}
                  placeholder="Add a memory..."
                  className="text-xs min-h-[60px] resize-none bg-sidebar-accent border-sidebar-border"
                />
                <div className="flex gap-1">
                  <Button size="sm" className="text-xs h-7 flex-1" onClick={handleAddMemory}>Add</Button>
                  <Button size="sm" variant="ghost" className="text-xs h-7" onClick={() => { setShowAddMemory(false); setNewMemoryText(""); }}>Cancel</Button>
                </div>
              </div>
            )}

            <div className="space-y-1">
              {memories?.map(m => (
                <div key={m.id} className={cn(
                  "text-xs p-2 rounded bg-sidebar-accent text-sidebar-accent-foreground border border-sidebar-border/50 group",
                  m.isPinned && "border-primary/40 bg-primary/5"
                )}>
                  {editingMemoryId === m.id ? (
                    <div className="space-y-1">
                      <Textarea
                        value={editingMemoryText}
                        onChange={e => setEditingMemoryText(e.target.value)}
                        className="text-xs min-h-[50px] resize-none bg-background border-border"
                        autoFocus
                      />
                      <div className="flex gap-1">
                        <button onClick={() => handleSaveMemoryEdit(m.id)} className="text-primary hover:opacity-80"><Check className="w-3 h-3" /></button>
                        <button onClick={() => { setEditingMemoryId(null); setEditingMemoryText(""); }} className="text-muted-foreground hover:opacity-80"><X className="w-3 h-3" /></button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-1">
                      <span className="flex-1 leading-relaxed">
                        {m.isPinned && <Pin className="w-2.5 h-2.5 inline mr-1 text-primary" />}
                        {m.content}
                      </span>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button onClick={() => { setEditingMemoryId(m.id); setEditingMemoryText(m.content); }} className="text-muted-foreground hover:text-foreground" title="Edit">
                          <Pencil className="w-2.5 h-2.5" />
                        </button>
                        <button onClick={() => handlePinMemory(m.id)} className={cn("hover:text-primary", m.isPinned ? "text-primary" : "text-muted-foreground")} title={m.isPinned ? "Unpin" : "Pin"}>
                          {m.isPinned ? <PinOff className="w-2.5 h-2.5" /> : <Pin className="w-2.5 h-2.5" />}
                        </button>
                        <button onClick={() => handleDeleteMemory(m.id)} className="text-muted-foreground hover:text-destructive" title="Delete">
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Scenario */}
          {character.scenario && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-sidebar-foreground/50 uppercase flex items-center gap-2">
                <BookOpen className="w-3 h-3" /> Scenario
              </h4>
              <div className="text-xs italic text-sidebar-foreground/80 leading-relaxed">
                {character.scenario}
              </div>
            </div>
          )}

          {/* Other conversations */}
          <div className="space-y-2">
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
        <header className="h-14 border-b border-border flex items-center justify-between px-4 bg-background/80 backdrop-blur-md sticky top-0 z-10 ml-12 md:ml-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="font-semibold truncate text-sm">{`${character.name}`}</div>
            {conversation.mood && (
              <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-wider bg-primary/20 text-primary border-primary/30 shrink-0">
                {conversation.mood}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-1 shrink-0">
            {/* Chat Mode Selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground">
                  {currentMode.label}
                  <ChevronDown className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {CHAT_MODES.map(mode => (
                  <DropdownMenuItem
                    key={mode.value}
                    onClick={() => handleChatModeChange(mode.value)}
                    className={cn("flex flex-col items-start gap-0.5", conversation.chatMode === mode.value && "bg-primary/10")}
                  >
                    <span className="font-medium">{mode.label}</span>
                    <span className="text-xs text-muted-foreground">{mode.description}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowSearch(p => !p)} title="Search messages">
              <Search className="w-4 h-4" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleExport}>
                  <Download className="w-4 h-4 mr-2" />
                  Export Chat
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleReset} className="text-destructive">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset Conversation
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Search Bar */}
        {showSearch && (
          <div className="px-4 py-2 border-b border-border bg-background/60 flex items-center gap-2 ml-0">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <Input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search messages..."
              className="h-8 border-0 bg-transparent focus-visible:ring-0 p-0"
              autoFocus
            />
            <button onClick={() => { setShowSearch(false); setSearchQuery(""); }} className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Message List */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 scroll-smooth">
          {isLoadingMsgs ? (
            <div className="space-y-4">
              <Skeleton className="w-3/4 h-24 rounded-2xl rounded-tl-sm" />
              <Skeleton className="w-2/3 h-16 rounded-2xl rounded-tr-sm ml-auto" />
            </div>
          ) : (
            <>
              {filteredMessages?.map((msg, i) => {
                const isUser = msg.role === "user";
                if (msg.role === "system") return null;

                return (
                  <div key={msg.id || i} className={cn("flex gap-3 group", isUser ? "ml-auto flex-row-reverse max-w-[85%]" : "mr-auto max-w-[90%]")}>
                    {!isUser && (
                      <Avatar className="w-9 h-9 border border-border shrink-0 mt-1">
                        <AvatarImage src={character.avatarUrl || undefined} className="object-cover" />
                        <AvatarFallback>{character.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                    )}
                    <div className="flex flex-col gap-1 min-w-0">
                      {editingMessageId === msg.id ? (
                        <div className="space-y-2">
                          <Textarea
                            value={editingContent}
                            onChange={e => setEditingContent(e.target.value)}
                            className="min-h-[80px] resize-y text-sm"
                            autoFocus
                          />
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleEditMessage(msg.id)}>Save</Button>
                            <Button size="sm" variant="ghost" onClick={() => { setEditingMessageId(null); setEditingContent(""); }}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className={cn(
                            "px-4 py-3 rounded-2xl text-[15px] leading-relaxed relative",
                            isUser
                              ? "bg-primary text-primary-foreground rounded-tr-sm"
                              : "bg-card border border-card-border text-card-foreground rounded-tl-sm shadow-sm",
                            msg.isPinned && "ring-1 ring-primary/50"
                          )}>
                            {msg.isPinned && (
                              <Pin className="w-2.5 h-2.5 absolute top-2 right-2 text-primary opacity-70" />
                            )}
                            {isUser ? (
                              <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                            ) : (
                              <Markdown content={msg.content} />
                            )}
                            {msg.isEdited && (
                              <span className="text-[10px] opacity-50 ml-1">(edited)</span>
                            )}
                          </div>
                          
                          {/* Message Actions */}
                          <div className={cn(
                            "flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity",
                            isUser ? "justify-end" : "justify-start pl-1"
                          )}>
                            <button
                              onClick={() => handleCopyMessage(msg.content)}
                              className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                              title="Copy"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handlePinMessage(msg.id)}
                              className={cn("p-1 rounded hover:bg-muted transition-colors", msg.isPinned ? "text-primary" : "text-muted-foreground hover:text-foreground")}
                              title={msg.isPinned ? "Unpin" : "Pin"}
                            >
                              {msg.isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                            </button>
                            {isUser && (
                              <button
                                onClick={() => { setEditingMessageId(msg.id); setEditingContent(msg.content); }}
                                className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                                title="Edit"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            )}
                            {!isUser && (
                              <button
                                onClick={() => handleRegenerate(msg.id)}
                                disabled={isStreaming}
                                className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
                                title="Regenerate"
                              >
                                <RefreshCw className={cn("w-3 h-3", regeneratingId === msg.id && "animate-spin")} />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteMessage(msg.id)}
                              className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-destructive transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
              
              {/* Streaming Message */}
              {isStreaming && streamingContent && (
                <div className="flex gap-3 max-w-[90%] mr-auto">
                  <Avatar className="w-9 h-9 border border-border shrink-0 mt-1">
                    <AvatarImage src={character.avatarUrl || undefined} className="object-cover" />
                    <AvatarFallback>{character.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="px-4 py-3 rounded-2xl text-[15px] leading-relaxed bg-card border border-card-border text-card-foreground rounded-tl-sm shadow-sm">
                    <Markdown content={streamingContent} />
                    <span className="inline-block w-2 h-4 ml-1 bg-primary animate-pulse align-middle" />
                  </div>
                </div>
              )}

              {isStreaming && !streamingContent && (
                <div className="flex gap-3 max-w-[90%] mr-auto">
                  <Avatar className="w-9 h-9 border border-border shrink-0 mt-1">
                    <AvatarImage src={character.avatarUrl || undefined} className="object-cover" />
                    <AvatarFallback>{character.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="px-4 py-3 rounded-2xl bg-card border border-card-border rounded-tl-sm shadow-sm">
                    <div className="flex gap-1 items-center h-5">
                      <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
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
              {lastAssistantMsg && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-10 w-10 text-muted-foreground hover:text-primary rounded-xl"
                  disabled={isStreaming}
                  title="Regenerate last response"
                  onClick={() => lastAssistantMsg && handleRegenerate(lastAssistantMsg.id)}
                >
                  <RefreshCw className={cn("w-5 h-5", isStreaming && regeneratingId === lastAssistantMsg?.id && "animate-spin")} />
                </Button>
              )}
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
              {currentMode.label} Mode • *Actions* • [Thoughts] • Shift+Enter for new line
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
