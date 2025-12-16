import { Sparkles } from "lucide-react";

interface AIBadgeProps {
  className?: string;
}

const AIBadge = ({ className = "" }: AIBadgeProps) => {
  return (
    <span className={`ai-badge ${className}`}>
      <Sparkles className="w-3 h-3" />
      AI-generated (mock data)
    </span>
  );
};

export default AIBadge;
