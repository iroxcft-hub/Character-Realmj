import React from "react";

// A simple regex-based markdown renderer tailored for Roleplay
// *italics for actions*
// [brackets for thoughts]
// **bold for emphasis**

interface MarkdownProps {
  content: string;
}

export function Markdown({ content }: MarkdownProps) {
  if (!content) return null;

  // Split by newlines to preserve paragraphs
  const paragraphs = content.split('\n');

  return (
    <div className="space-y-4">
      {paragraphs.map((paragraph, pIdx) => {
        if (!paragraph.trim()) return <br key={pIdx} />;
        
        // Very basic lexer for custom RP markdown
        // 1. **bold**
        // 2. *actions* (italics, often colored differently in RP)
        // 3. [thoughts] (muted color)
        
        let elements: React.ReactNode[] = [];
        let currentText = paragraph;
        let keyCounter = 0;

        const pushText = (text: string) => {
          if (text) elements.push(<span key={keyCounter++}>{text}</span>);
        };

        while (currentText.length > 0) {
          // Look for patterns
          const boldMatch = currentText.match(/\*\*(.*?)\*\*/);
          const italicMatch = currentText.match(/\*(.*?)\*/);
          const thoughtMatch = currentText.match(/\[(.*?)\]/);

          // Find the earliest match
          const matches = [
            { type: 'bold', match: boldMatch },
            { type: 'italic', match: italicMatch },
            { type: 'thought', match: thoughtMatch }
          ].filter(m => m.match !== null);

          if (matches.length === 0) {
            pushText(currentText);
            break;
          }

          // Get earliest match
          matches.sort((a, b) => a.match!.index! - b.match!.index!);
          const firstMatch = matches[0];
          const matchData = firstMatch.match!;
          
          // Push text before match
          pushText(currentText.substring(0, matchData.index));

          // Push formatted element
          const content = matchData[1];
          if (firstMatch.type === 'bold') {
            elements.push(<strong key={keyCounter++} className="font-bold text-primary-foreground/90 dark:text-primary-foreground">{content}</strong>);
          } else if (firstMatch.type === 'italic') {
            elements.push(<em key={keyCounter++} className="italic text-primary/80 font-serif">{content}</em>);
          } else if (firstMatch.type === 'thought') {
            elements.push(<span key={keyCounter++} className="text-muted-foreground/70 italic text-sm">[{content}]</span>);
          }

          // Advance current text
          currentText = currentText.substring(matchData.index! + matchData[0].length);
        }

        return (
          <p key={pIdx} className="leading-relaxed whitespace-pre-wrap">
            {elements}
          </p>
        );
      })}
    </div>
  );
}
