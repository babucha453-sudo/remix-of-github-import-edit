import { Link } from "react-router-dom";
import { LazyImage } from "@/components/common/LazyImage";
import { PageLayout } from "@/components/layout/PageLayout";
import { Section } from "@/components/layout/Section";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { Button } from "@/components/ui/button";
import { SEOHead } from "@/components/seo/SEOHead";
import { useRealCounts } from "@/hooks/useRealCounts";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { useSeoPageContent } from "@/hooks/useSeoPageContent";
import {
  Target,
  Heart,
  Shield,
  Users,
  Award,
  CheckCircle,
  ArrowRight,
  Building2,
  Sparkles,
  Globe,
  TrendingUp,
  Star
} from "lucide-react";

const AboutPage = () => {
  const { data: counts } = useRealCounts();
  const { data: siteSettings } = useSiteSettings();
  const { data: seoContent } = useSeoPageContent("about");

  const values = [
    { icon: Heart, title: "Patient First", description: "Every decision we make prioritizes patient welfare and satisfaction.", color: "from-coral/20 to-pink/10" },
    { icon: Shield, title: "Transparency", description: "Verification badges are shown listing by listing, only where a practice has one.", color: "from-primary/20 to-teal/10" },
    { icon: Target, title: "Clarity", description: "We aim to show clear, useful information about each practice.", color: "from-gold/20 to-amber-500/10" },
    { icon: Users, title: "Community", description: "Building connections between patients and the right dental providers.", color: "from-purple/20 to-indigo-500/10" },
  ];

  // Only show figures that come from real data
  const stats = [
    { value: counts?.clinics?.toLocaleString(), label: "Dental Practices", icon: Building2 },
    { value: counts?.cities?.toLocaleString(), label: "Cities Covered", icon: Globe },
    { value: counts?.states?.toLocaleString(), label: "States Covered", icon: Star },
  ].filter((stat) => stat.value && stat.value !== "0");

  return (
    <PageLayout>
      <SEOHead
        title={seoContent?.meta_title || "About AppointPanda | Dental Directory"}
        description={seoContent?.meta_description || "Learn about AppointPanda, a dental directory that helps people in the United States find dentists and request appointments online."}
        canonical="/about/"
        keywords={['about appointpanda', 'dental directory', 'find dentist', 'dental care platform']}
      />

      {/* Dark Hero Section */}
      <section className="relative bg-dark-section text-dark-section-foreground overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.15),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(139,92,246,0.1),transparent_50%)]" />
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-purple/10 rounded-full blur-3xl" />
        
        <div className="container relative py-20 md:py-28">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-sm font-bold text-primary">About Us</span>
            </div>
            
            <h1 className="font-display text-4xl md:text-6xl font-bold mb-6">
              Making Quality Dental Care{" "}
              <span className="text-gradient">Accessible</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-dark-section-foreground/70 max-w-2xl mx-auto mb-8">
              A dental directory connecting patients with dental practices in California, Massachusetts, Connecticut and New Jersey.
            </p>

            <div className="flex flex-wrap justify-center gap-4">
              <Button asChild size="lg" className="rounded-2xl font-bold shadow-glow">
                <Link to="/search">
                  Find a Dentist
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-2xl font-bold border-white/40 text-white bg-white/10 hover:bg-white/20">
                <Link to="/list-your-practice">List Your Practice</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      {stats.length > 0 && (
        <Section variant="primary" size="sm" className="-mt-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {stats.map((stat, i) => (
              <div key={i} className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary-foreground/10 mb-3">
                  <stat.icon className="h-6 w-6" />
                </div>
                <p className="font-display text-3xl md:text-4xl font-bold">{stat.value}</p>
                <p className="text-primary-foreground/80 font-medium mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Mission Section */}
      <Section size="lg">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-primary text-sm font-bold uppercase tracking-wider">Our Mission</span>
            <h2 className="font-display text-3xl md:text-4xl font-bold mt-2 mb-6">
              Connecting Patients with <span className="text-primary">Dentists</span>
            </h2>
            <p className="text-muted-foreground text-lg leading-relaxed mb-6">
              We believe everyone deserves access to quality dental care. AppointPanda was founded with a simple mission: 
              to connect patients with dental professionals in the states we cover.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-6">
              Patients can find and compare dentists and send appointment requests. Please confirm a provider's license, 
              services, and fees directly with the practice or your state dental board.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {["Search by Location", "Search by Treatment", "Insurance Information", "Online Appointment Requests"].map((item, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                  <CheckCircle className="h-5 w-5 text-primary flex-shrink-0" />
                  <span className="font-medium">{item}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="aspect-square rounded-3xl overflow-hidden shadow-elevated">
              <LazyImage
                src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=800"
                alt="Professional team connecting patients with dental care"
                className="w-full h-full"
              />
            </div>
            <div className="absolute -bottom-6 -left-6 w-48 h-48 bg-primary/10 rounded-3xl blur-2xl" />
            <div className="absolute -top-6 -right-6 w-32 h-32 bg-purple/10 rounded-3xl blur-2xl" />
            
            {/* Floating stat card */}
            {!!counts?.clinics && (
              <div className="absolute -bottom-4 -right-4 card-modern p-4 shadow-elevated">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <TrendingUp className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{counts.clinics.toLocaleString()}</p>
                    <p className="text-sm text-muted-foreground">Practices Listed</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </Section>

      {/* Values */}
      <Section variant="muted" size="lg">
        <SectionHeader
          label="What We Stand For"
          title="Our Core"
          highlight="Values"
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map((value, i) => (
            <div key={i} className="card-modern p-6 text-center card-hover">
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${value.color} flex items-center justify-center mx-auto mb-4`}>
                <value.icon className="h-8 w-8 text-primary" />
              </div>
              <h3 className="font-display text-lg font-bold mb-2">{value.title}</h3>
              <p className="text-sm text-muted-foreground">{value.description}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* CTA */}
      <Section variant="dark" size="lg">
        <div className="text-center">
          <h2 className="font-display text-3xl md:text-4xl font-bold mb-4 text-dark-section-foreground">
            Ready to find your dentist?
          </h2>
          <p className="text-dark-section-foreground/70 mb-8 max-w-xl mx-auto">
            Search by city or treatment and request an appointment online.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button asChild size="lg" className="rounded-2xl font-bold shadow-glow">
              <Link to="/search">
                Find a Dentist
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-2xl font-bold border-white/40 text-white bg-white/10 hover:bg-white/20">
              <Link to="/list-your-practice">List Your Practice</Link>
            </Button>
          </div>
        </div>
      </Section>
    </PageLayout>
  );
};

export default AboutPage;
