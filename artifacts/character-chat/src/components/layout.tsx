import { Link, useLocation } from "wouter";
import { Users, Heart, MessageSquare, PlusCircle, Menu, UserCircle } from "lucide-react";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const isMobile = useIsMobile();

  const navItems = [
    { href: "/", label: "Discover", icon: Users },
    { href: "/favorites", label: "Favorites", icon: Heart },
    { href: "/conversations", label: "Conversations", icon: MessageSquare },
    { href: "/persona", label: "My Persona", icon: UserCircle },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border">
      <div className="p-6">
        <Link href="/">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-primary cursor-pointer">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <span className="text-primary text-lg leading-none">C</span>
            </div>
            CharacterVerse
          </div>
        </Link>
      </div>
      
      <div className="flex-1 px-4 py-2 space-y-8">
        <div>
          <p className="px-2 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-4">
            Navigation
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                    )}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          <p className="px-2 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-4">
            Create
          </p>
          <div className="px-2">
            <Link href="/characters/new">
              <Button className="w-full justify-start gap-2" variant="secondary">
                <PlusCircle className="w-4 h-4" />
                New Character
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  // Hide the layout sidebar on the chat page — it has its own sidebar
  const isChatPage = location.startsWith("/chat/");

  if (isChatPage) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {isMobile ? (
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="absolute top-4 left-4 z-50 md:hidden">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64 border-r-sidebar-border">
            <SidebarContent />
          </SheetContent>
        </Sheet>
      ) : (
        <div className="w-64 flex-shrink-0 hidden md:block">
          <SidebarContent />
        </div>
      )}
      
      <main className="flex-1 overflow-auto relative">
        {children}
      </main>
    </div>
  );
}
