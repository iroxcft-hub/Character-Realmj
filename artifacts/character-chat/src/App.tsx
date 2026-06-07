import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import NotFound from "@/pages/not-found";
import Layout from "@/components/layout";
import Home from "@/pages/home";
import Favorites from "@/pages/favorites";
import Conversations from "@/pages/conversations";
import CharacterProfile from "@/pages/character-profile";
import CharacterForm from "@/pages/character-form";
import Chat from "@/pages/chat";
import PersonaPage from "@/pages/persona";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: 2,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/favorites" component={Favorites} />
        <Route path="/conversations" component={Conversations} />
        <Route path="/persona" component={PersonaPage} />
        <Route path="/characters/new" component={CharacterForm} />
        <Route path="/characters/:id/edit" component={CharacterForm} />
        <Route path="/characters/:id" component={CharacterProfile} />
        <Route path="/chat/:conversationId" component={Chat} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
