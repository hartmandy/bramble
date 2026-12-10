import * as React from "react";
import { ChevronDown } from "lucide-react";

interface AccordionProps {
  children: React.ReactNode;
  type?: "single" | "multiple";
  defaultValue?: string | string[];
  className?: string;
}

interface AccordionContextValue {
  openItems: Set<string>;
  toggleItem: (value: string) => void;
  type: "single" | "multiple";
}

const AccordionContext = React.createContext<AccordionContextValue | null>(null);

export function Accordion({
  children,
  type = "single",
  defaultValue,
  className = ""
}: AccordionProps) {
  const [openItems, setOpenItems] = React.useState<Set<string>>(() => {
    if (defaultValue) {
      return new Set(Array.isArray(defaultValue) ? defaultValue : [defaultValue]);
    }
    return new Set();
  });

  const toggleItem = React.useCallback((value: string) => {
    setOpenItems(prev => {
      const next = new Set(prev);
      if (next.has(value)) {
        next.delete(value);
      } else {
        if (type === "single") {
          next.clear();
        }
        next.add(value);
      }
      return next;
    });
  }, [type]);

  return (
    <AccordionContext.Provider value={{ openItems, toggleItem, type }}>
      <div className={className}>{children}</div>
    </AccordionContext.Provider>
  );
}

interface AccordionItemProps {
  children: React.ReactNode;
  value: string;
  className?: string;
}

export function AccordionItem({ children, value, className = "" }: AccordionItemProps) {
  return (
    <div className={`border-b ${className}`} data-value={value}>
      {children}
    </div>
  );
}

interface AccordionTriggerProps {
  children: React.ReactNode;
  className?: string;
}

export function AccordionTrigger({ children, className = "" }: AccordionTriggerProps) {
  const context = React.useContext(AccordionContext);
  const itemElement = React.useRef<HTMLButtonElement>(null);

  if (!context) {
    throw new Error("AccordionTrigger must be used within Accordion");
  }

  const value = itemElement.current?.closest("[data-value]")?.getAttribute("data-value") || "";
  const isOpen = context.openItems.has(value);

  return (
    <button
      ref={itemElement}
      type="button"
      className={`flex w-full items-center justify-between py-4 font-medium transition-all hover:underline ${className}`}
      onClick={() => context.toggleItem(value)}
    >
      {children}
      <ChevronDown
        className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
          isOpen ? "rotate-180" : ""
        }`}
      />
    </button>
  );
}

interface AccordionContentProps {
  children: React.ReactNode;
  className?: string;
}

export function AccordionContent({ children, className = "" }: AccordionContentProps) {
  const context = React.useContext(AccordionContext);
  const itemElement = React.useRef<HTMLDivElement>(null);

  if (!context) {
    throw new Error("AccordionContent must be used within Accordion");
  }

  const value = itemElement.current?.closest("[data-value]")?.getAttribute("data-value") || "";
  const isOpen = context.openItems.has(value);

  return (
    <div
      ref={itemElement}
      className={`overflow-hidden transition-all ${
        isOpen ? "animate-accordion-down" : "animate-accordion-up"
      }`}
      style={{
        display: isOpen ? "block" : "none",
      }}
    >
      <div className={`pb-4 pt-0 ${className}`}>{children}</div>
    </div>
  );
}
