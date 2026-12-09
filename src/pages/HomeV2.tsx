import {
  ArrowRight, Shield, Star, MapPin,
  TrendingUp, Zap, Calendar,
  Globe, Target,
  CreditCard, ArrowUpRight, Search,
  Sparkles
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { SEOHead } from "@/components/seo/SEOHead";
import { SyncStructuredData } from "@/components/seo/SyncStructuredData";
import { useSeoPageContent } from "@/hooks/useSeoPageContent";
import { useStatesWithClinics } from "@/hooks/useLocations";
import { useRealCounts } from "@/hooks/useRealCounts";
import { useTreatments } from "@/hooks/useTreatments";
import { useTopDentistsPerLocation } from "@/hooks/useProfiles";
import { AutoScrollCarousel } from "@/components/AutoScrollCarousel";
import { EmailCapture } from "@/components/EmailCapture";
import { AppointPandaHero } from "@/components/ui/appointpanda-hero";

const GlowOrbs = ({ colors = ["teal", "cyan"], className = "" }: { colors?: string[]; className?: string }) => (
  <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
    <motion.div
      className="absolute top-[-8%] left-[5%] w-[600px] h-[600px] rounded-full max-md:hidden"
      style={{ background: `radial-gradient(circle, rgba(13, 148, 136, 0.2) 0%, transparent 70%)` }}
      animate={{ scale: [1, 1.15, 1], x: [0, 40, 0] }}
      transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
    />
    <motion.div
      className="absolute bottom-[-5%] right-[5%] w-[500px] h-[500px] rounded-full max-md:hidden"
      style={{ background: `radial-gradient(circle, rgba(6, 182, 212, 0.12) 0%, transparent 70%)` }}
      animate={{ scale: [1.1, 1, 1.1], y: [0, -30, 0] }}
      transition={{ duration: 10, repeat: Infinity, delay: 1, ease: "easeInOut" }}
    />
    <div className="absolute inset-0 opacity-[0.015]" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "50px 50px" }} />
  </div>
);

const fadeUp = (shouldReduceMotion: boolean, delay = 0) =>
  shouldReduceMotion ? {} : { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { delay, duration: 0.6 } };

const SectionHeader = ({ title, highlight, subtitle, shouldReduceMotion, delay = 0 }: {
  title: string; highlight: string; subtitle?: string; shouldReduceMotion: boolean; delay?: number;
}) => (
  <motion.div {...fadeUp(shouldReduceMotion, delay)} className="text-center mb-14">
    <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4 leading-tight">
      {title} <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-emerald-300 to-cyan-300">{highlight}</span>
    </h2>
    {subtitle && <p className="text-slate-400 text-base md:text-lg max-w-2xl mx-auto">{subtitle}</p>}
  </motion.div>
);

const HomeV2 = () => {
  const shouldReduceMotion = useReducedMotion();
  const { data: states } = useStatesWithClinics();
  const { data: realCounts } = useRealCounts();
  const { data: treatments } = useTreatments();
  const { data: profiles } = useTopDentistsPerLocation(20);
  const { data: seoContent } = useSeoPageContent("/");

  const features = [
    { icon: Shield, title: "Local Listings", desc: "Browse dentists and clinics by city" },
    { icon: Zap, title: "Online Requests", desc: "Request an appointment online" },
    { icon: Star, title: "Ratings at a Glance", desc: "See a listing's rating where available" },
    { icon: CreditCard, title: "Insurance Accepted", desc: "Filter by your plan" },
  ];

  const howItWorks = [
    { num: "1", title: "Search", desc: "Enter your location & treatment", icon: Search },
    { num: "2", title: "Compare", desc: "View profiles, services & ratings", icon: Target },
    { num: "3", title: "Book", desc: "Request an appointment online", icon: Calendar },
  ];

  const dentistBenefits = [
    { icon: TrendingUp, title: "Get More Patients", desc: "Reach people searching for dentists" },
    { icon: Calendar, title: "Smart Scheduling", desc: "Manage appointment requests" },
    { icon: Star, title: "Build Reputation", desc: "Collect & showcase reviews" },
    { icon: Globe, title: "Local SEO", desc: "Get found in your area" },
  ];

  const popularTreatments = treatments?.slice(0, 12) || [];

  const carouselProfiles = profiles?.map(p => ({
    name: p.name,
    specialty: p.specialty || 'Dental Professional',
    location: p.location || 'United States',
    rating: p.rating,
    image: p.image || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400',
    slug: p.slug,
    type: p.type,
  })) || [];

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={seoContent?.meta_title || "Find Dentists Near You | AppointPanda"}
        description={seoContent?.meta_description || "Search dentists and dental clinics by city and treatment on AppointPanda, then contact the practice or request an appointment online."}
        canonical="/"
      />
      <SyncStructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'AppointPanda',
          url: 'https://www.appointpanda.com',
          description: 'Find dentists and request appointments. Browse by location, treatment, or insurance.',
          potentialAction: {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: 'https://www.appointpanda.com/search?q={search_term_string}',
            },
            'query-input': 'required name=search_term_string',
          },
        }}
        id="homepage-website-schema"
      />
      <Navbar />

      <AppointPandaHero />

      {/* HOW IT WORKS */}
      <section className="relative py-20 md:py-28 bg-gradient-to-b from-slate-950 via-[#0a1628] to-slate-950 overflow-hidden">
        <GlowOrbs />
        <div className="container mx-auto px-4 relative z-10">
          <SectionHeader title="Book in" highlight="3 Easy Steps" subtitle="Search, compare, and request an appointment online." shouldReduceMotion={shouldReduceMotion} />

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {howItWorks.map((step, i) => (
              <motion.div
                key={i}
                {...fadeUp(shouldReduceMotion, 0.1 + i * 0.15)}
                className="group relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 text-center hover:bg-white/[0.07] hover:border-teal-500/30 transition-all duration-500"
              >
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-500 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-teal-500/25">
                  <step.icon className="h-9 w-9 text-white" />
                </div>
                <div className="inline-flex items-center gap-1.5 bg-teal-500/10 text-teal-300 text-xs font-bold px-3 py-1 rounded-full mb-4 border border-teal-500/20">
                  <Sparkles className="h-3 w-3" />
                  Step {step.num}
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{step.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="relative py-20 md:py-28 bg-gradient-to-b from-slate-950 via-[#0d1b2a] to-slate-950 overflow-hidden">
        <GlowOrbs colors={["cyan", "teal"]} />
        <div className="container mx-auto px-4 relative z-10">
          <SectionHeader title="Why Use" highlight="AppointPanda" subtitle="Find dentists by location, treatment, and insurance." shouldReduceMotion={shouldReduceMotion} />

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-5xl mx-auto">
            {features.map((feature, i) => (
              <motion.div
                key={i}
                {...fadeUp(shouldReduceMotion, 0.1 + i * 0.1)}
                whileHover={{ y: -6, transition: { duration: 0.2 } }}
                className="group bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/[0.07] hover:border-teal-500/30 transition-all duration-300"
              >
                <div className="h-14 w-14 rounded-xl bg-teal-500/10 flex items-center justify-center mb-4 border border-teal-500/20">
                  <feature.icon className="h-7 w-7 text-teal-400" />
                </div>
                <h3 className="font-bold text-white mb-2">{feature.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED DENTISTS */}
      {carouselProfiles.length > 0 && (
        <section className="relative py-20 md:py-28 bg-gradient-to-b from-slate-950 via-[#0a1628] to-slate-950 overflow-hidden">
          <GlowOrbs />
          <div className="container mx-auto px-4 relative z-10">
            <SectionHeader title="Featured" highlight="Dentists" subtitle="Dental practices listed on AppointPanda" shouldReduceMotion={shouldReduceMotion} />

            <motion.div {...fadeUp(shouldReduceMotion, 0.2)} className="relative">
              <AutoScrollCarousel doctors={carouselProfiles} />
            </motion.div>
          </div>
        </section>
      )}

      {/* SERVICES */}
      <section className="relative py-20 md:py-28 bg-gradient-to-b from-slate-950 via-[#0d1b2a] to-slate-950 overflow-hidden">
        <GlowOrbs colors={["cyan", "teal"]} />
        <div className="container mx-auto px-4 relative z-10">
          <SectionHeader title="Comprehensive" highlight="Dental Services" subtitle="From routine cleanings to advanced cosmetic procedures, find dentists for all your dental needs." shouldReduceMotion={shouldReduceMotion} />

          <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-w-5xl mx-auto">
            {popularTreatments.slice(0, 12).map((treatment, i) => (
              <motion.div
                key={treatment.id}
                {...fadeUp(shouldReduceMotion, 0.05 + i * 0.04)}
              >
                <Link
                  to={`/services/${treatment.slug}`}
                  className="group flex items-center justify-between bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 hover:bg-white/[0.07] hover:border-teal-500/30 transition-all duration-300"
                >
                  <span className="font-medium text-slate-200 group-hover:text-teal-300 transition-colors">{treatment.name}</span>
                  <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-teal-400 transition-colors" />
                </Link>
              </motion.div>
            ))}
          </div>

          <motion.div {...fadeUp(shouldReduceMotion, 0.4)} className="text-center mt-10">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 text-teal-400 font-semibold hover:text-teal-300 transition-colors group"
            >
              View All Services <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* BROWSE BY STATE */}
      <section className="relative py-20 md:py-28 bg-gradient-to-b from-slate-950 via-[#0a1628] to-slate-950 overflow-hidden">
        <GlowOrbs />
        <div className="container mx-auto px-4 relative z-10">
          <SectionHeader title="Find Dentists in Your" highlight="State" subtitle="Browse dentists in California, Massachusetts, Connecticut, and New Jersey" shouldReduceMotion={shouldReduceMotion} />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {[
              { name: 'California', slug: 'ca', abbr: 'CA', cities: ['Los Angeles', 'San Francisco', 'San Diego'] },
              { name: 'Massachusetts', slug: 'ma', abbr: 'MA', cities: ['Boston', 'Worcester', 'Cambridge'] },
              { name: 'Connecticut', slug: 'ct', abbr: 'CT', cities: ['Hartford', 'New Haven', 'Stamford'] },
              { name: 'New Jersey', slug: 'nj', abbr: 'NJ', cities: ['Newark', 'Jersey City', 'Trenton'] },
            ].map((state, i) => (
              <motion.div
                key={state.slug}
                {...fadeUp(shouldReduceMotion, 0.1 + i * 0.1)}
                whileHover={{ scale: 1.03, transition: { duration: 0.2 } }}
                className="group bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-5 hover:bg-white/[0.07] hover:border-teal-500/30 transition-all duration-300"
              >
                <Link to={`/${state.slug}`} className="flex items-center gap-3 mb-3">
                  <div className="h-10 w-10 rounded-lg bg-teal-500/10 flex items-center justify-center border border-teal-500/20">
                    <MapPin className="h-5 w-5 text-teal-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white">{state.name}</h3>
                    <p className="text-sm text-slate-500">{state.abbr}</p>
                  </div>
                </Link>
                <div className="space-y-1.5">
                  {state.cities.map((city) => (
                    <Link
                      key={city}
                      to={`/${state.slug}/${city.toLowerCase().replace(/ /g, '-')}`}
                      className="block text-sm text-slate-400 hover:text-teal-300 transition-colors"
                    >
                      {city}
                    </Link>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FOR DENTISTS */}
      <section className="relative py-20 md:py-28 bg-gradient-to-b from-slate-950 via-[#0a1628] to-slate-950 overflow-hidden">
        <GlowOrbs />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div {...fadeUp(shouldReduceMotion)} className="max-w-5xl mx-auto bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 md:p-12 shadow-2xl">
            <div className="grid md:grid-cols-2 gap-10 items-center">
              <motion.div {...fadeUp(shouldReduceMotion, 0.1)}>
                <div className="inline-flex items-center gap-2 bg-teal-500/10 text-teal-300 px-3 py-1.5 rounded-full text-xs font-bold mb-4 border border-teal-500/20">
                  <Sparkles className="h-3.5 w-3.5" />
                  For Dental Professionals
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
                  Grow Your Practice with <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-emerald-300">AppointPanda</span>
                </h2>
                <p className="text-slate-400 mb-6 leading-relaxed">
                  List your practice, manage your profile, and receive appointment requests online.
                </p>
                <Link to="/list-your-practice">
                  <Button className="bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 font-bold rounded-full px-8 h-12 text-base shadow-lg shadow-teal-500/25">
                    List Your Practice Free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </motion.div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {dentistBenefits.map((item, i) => (
                  <motion.div
                    key={i}
                    {...fadeUp(shouldReduceMotion, 0.15 + i * 0.1)}
                    className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10 hover:bg-white/[0.07] hover:border-teal-500/30 transition-all duration-300"
                  >
                    <item.icon className="h-6 w-6 text-teal-400 mb-2" />
                    <div className="font-bold text-white text-sm">{item.title}</div>
                    <div className="text-sm text-slate-400">{item.desc}</div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative py-20 md:py-28 bg-gradient-to-br from-slate-950 via-[#0a1628] to-slate-950 overflow-hidden">
        <GlowOrbs />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div {...fadeUp(shouldReduceMotion)} className="max-w-2xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
              Ready to Find Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-emerald-300 to-cyan-300">Perfect Dentist</span>?
            </h2>
            <p className="text-slate-400 mb-10 text-lg leading-relaxed max-w-xl mx-auto">
              Search by city and treatment, then contact a practice or request an appointment.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/search">
                <Button size="lg" className="h-14 px-10 font-bold rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-lg shadow-xl shadow-teal-500/25">
                  Find a Dentist Now
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/list-your-practice">
                <Button size="lg" variant="outline" className="h-14 px-10 font-bold rounded-full border-slate-600 text-white hover:bg-white/10 text-lg">
                  I'm a Dentist
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* EMAIL CAPTURE */}
      <section className="relative py-16 md:py-20 bg-gradient-to-b from-slate-950 to-slate-900 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.012]" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-2xl mx-auto">
            <EmailCapture
              headline="Get AppointPanda Updates"
              subtext="Leave your email to hear about AppointPanda updates"
            />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomeV2;
