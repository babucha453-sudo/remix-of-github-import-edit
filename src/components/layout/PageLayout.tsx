import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { cn } from "@/lib/utils";
import { useRouter } from "next/router";
import { PageNotes } from "@/dir/PageNotes";

interface PageLayoutProps {
  children: React.ReactNode;
  className?: string;
  showNavbar?: boolean;
  showFooter?: boolean;
}

export const PageLayout = ({
  children,
  className,
  showNavbar = true,
  showFooter = true
}: PageLayoutProps) => {
  const { pathname } = useRouter();
  return (
    <div className={cn("x-legacy min-h-screen bg-background flex flex-col overflow-x-clip", className)}>
      {showNavbar && <Navbar />}
      <main className="flex-1">
        {children}
        <PageNotes path={pathname} />
      </main>
      {showFooter && <Footer />}
    </div>
  );
};
