import * as React from "react";
import { cn } from "@/utils";

const AccordionContext = React.createContext({});

const Accordion = ({ type, defaultValue, children, ...props }) => {
  const [openItems, setOpenItems] = React.useState(
    defaultValue ? [defaultValue] : []
  );

  const toggleItem = (value) => {
    if (type === "single") {
      setOpenItems(openItems.includes(value) ? [] : [value]);
    } else {
      setOpenItems(
        openItems.includes(value)
          ? openItems.filter((item) => item !== value)
          : [...openItems, value]
      );
    }
  };

  return (
    <AccordionContext.Provider value={{ openItems, toggleItem }}>
      <div {...props}>{children}</div>
    </AccordionContext.Provider>
  );
};

const AccordionItem = ({ value, className, children, ...props }) => {
  return (
    <div className={cn("border-b", className)} {...props}>
      <AccordionContext.Provider value={{ ...React.useContext(AccordionContext), value }}>
        {children}
      </AccordionContext.Provider>
    </div>
  );
};

const AccordionTrigger = ({ className, children, ...props }) => {
  const { openItems, toggleItem, value } = React.useContext(AccordionContext);
  const isOpen = openItems?.includes(value);

  return (
    <button
      className={cn(
        "flex flex-1 items-center justify-between py-4 font-medium transition-all hover:underline w-full text-left",
        className
      )}
      onClick={() => toggleItem(value)}
      {...props}
    >
      {children}
      <svg
        className={cn(
          "h-4 w-4 shrink-0 transition-transform duration-200",
          isOpen && "rotate-180"
        )}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </button>
  );
};

const AccordionContent = ({ className, children, forceMount, ...props }) => {
  const { openItems, value } = React.useContext(AccordionContext);
  const isOpen = openItems?.includes(value);

  if (!forceMount && !isOpen) return null;

  return (
    <div
      className={cn(
        "overflow-hidden text-sm transition-all",
        isOpen ? "animate-accordion-down" : "animate-accordion-up hidden",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
