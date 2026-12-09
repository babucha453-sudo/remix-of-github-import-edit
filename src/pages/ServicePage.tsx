import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { PageLayout } from "@/components/layout/PageLayout";
import { Section } from "@/components/layout/Section";
import { AISmartSearch } from "@/components/ai";
import { DentistListFrame, LocationQuickLinks } from "@/components/location";
import { SEOContentBlock } from "@/components/seo/SEOContentBlock";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SEOHead } from "@/components/seo/SEOHead";
import { StructuredData } from "@/components/seo/StructuredData";
import { SyncStructuredData } from "@/components/seo/SyncStructuredData";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { useProfiles } from "@/hooks/useProfiles";
import { useSeoPageContent, parseMarkdownContent, parseFaqFromContent } from "@/hooks/useSeoPageContent";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { 
  MapPin,
  Stethoscope
} from "lucide-react";

const MIN_PROFILE_COUNT = 2; // noindex pages with fewer than 2 providers

const ServicePage = () => {
  const { serviceSlug: serviceSlugParam } = useParams();
  const serviceSlug = serviceSlugParam || "";

  // Fetch SEO content
  const seoSlug = `services/${serviceSlug}`;
  const { data: seoContent, isLoading: seoContentLoading, isFetching: seoContentFetching } = useSeoPageContent(seoSlug);

  // IMPORTANT: Don't hide content during background refetches - only show loading state when no data exists
  const isSeoContentPending = !seoContent && (seoContentLoading || seoContentFetching);

  // Fetch treatment data
  const { data: treatment, isLoading: treatmentLoading } = useQuery({
    queryKey: ["treatment", serviceSlug],
    queryFn: async () => {
      const { data } = await supabase
        .from("treatments")
        .select("*")
        .eq("slug", serviceSlug)
        .maybeSingle();
      return data;
    },
  });

  // Fetch related treatments
  const { data: relatedTreatments } = useQuery({
    queryKey: ["related-treatments", serviceSlug],
    queryFn: async () => {
      const { data } = await supabase
        .from("treatments")
        .select("*")
        .eq("is_active", true)
        .neq("slug", serviceSlug)
        .order("display_order")
        .limit(6);
      return data || [];
    },
  });

  // Fetch profiles - all dentists/clinics
  const { data: profiles, isLoading: profilesLoading } = useProfiles({
    limit: 50,
  });

  // Fetch states for interlinking
  const { data: states } = useQuery({
    queryKey: ["states"],
    queryFn: async () => {
      const { data } = await supabase
        .from("states")
        .select("*")
        .eq("is_active", true)
        .order("display_order");
      return data || [];
    },
  });

  const treatmentName = treatment?.name || serviceSlug.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase());

  // Parse SEO content
  const parsedContent = seoContent?.content ? parseMarkdownContent(seoContent.content) : null;
  // Use dedicated faqs column first, fallback to parsing from content for legacy pages
  const seoFaqs = seoContent?.faqs && Array.isArray(seoContent.faqs) && seoContent.faqs.length > 0
    ? seoContent.faqs
    : seoContent?.content ? parseFaqFromContent(seoContent.content) : [];

  // Signal prerender
  const isDataReady = !treatmentLoading && !profilesLoading;
  usePrerenderReady(isDataReady);

  // Only noindex once listings have actually loaded (never during server render)
  const shouldNoIndex = profiles !== undefined && profiles.length < MIN_PROFILE_COUNT;

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Dental Services", href: "/services" },
    { label: treatmentName },
  ];

  const serviceFaqSets = [
    [
      { q: `What is ${treatmentName}?`, a: treatment?.description || `${treatmentName} is a professional dental procedure designed to improve your oral health and smile. Ask your dentist whether it is suitable for you.` },
      { q: `How long does ${treatmentName} take?`, a: `Duration varies depending on individual needs. A typical ${treatmentName.toLowerCase()} session can take 30 minutes to 2 hours. Your dentist will provide an accurate estimate.` },
      { q: `Is ${treatmentName} painful?`, a: `Modern dental techniques and anesthesia make most procedures comfortable. Your dentist will discuss pain management options.` },
      { q: `How much does ${treatmentName} cost?`, a: `Costs vary by clinic and treatment needs. We recommend booking a consultation. Many clinics accept insurance and offer payment plans.` },
    ],
    [
      { q: `Who is a good candidate for ${treatmentName}?`, a: `${treatmentName} is suitable for patients seeking to improve their dental health and appearance. A consultation with a qualified dentist will determine if this treatment is right for you.` },
      { q: `How long do results from ${treatmentName} last?`, a: `With proper care and maintenance, results from ${treatmentName.toLowerCase()} can last for many years. Your dentist will provide specific aftercare instructions.` },
      { q: `What is the recovery time for ${treatmentName}?`, a: `Recovery time varies by individual and treatment complexity. Most patients can return to normal activities within a few days to a week after the procedure.` },
      { q: `Are there alternatives to ${treatmentName}?`, a: `Yes, there may be alternative treatments available depending on your specific dental needs. Discuss all options with your dentist during your consultation.` },
    ],
    [
      { q: `What happens during a ${treatmentName} procedure?`, a: `During the ${treatmentName.toLowerCase()} procedure, your dentist will evaluate your needs, prepare the treatment area, and perform the procedure using modern dental techniques.` },
      { q: `How do I prepare for ${treatmentName}?`, a: `Your dentist will provide specific pre-treatment instructions. This may include avoiding certain foods, medications, or arrangements for transportation.` },
      { q: `What aftercare is needed for ${treatmentName}?`, a: `After ${treatmentName.toLowerCase()}, follow your dentist's aftercare instructions which may include avoiding certain foods, maintaining oral hygiene, and scheduling follow-up visits.` },
      { q: `Does insurance cover ${treatmentName}?`, a: `Many dental insurance plans provide coverage for ${treatmentName.toLowerCase()}. Contact your insurance provider to understand your specific benefits and coverage.` },
    ],
    [
      { q: `Where can I get ${treatmentName} done?`, a: `Search the directory for dental practices near you, and confirm with the office that it provides ${treatmentName.toLowerCase()}.` },
      { q: `How do I find a ${treatmentName} provider?`, a: `Look for relevant training and experience in ${treatmentName.toLowerCase()}, check the license with your state dental board, and ask to see examples of similar cases.` },
      { q: `What questions should I ask about ${treatmentName}?`, a: `Ask about the dentist's experience, success rates, potential risks, recovery time, and post-treatment care requirements for ${treatmentName.toLowerCase()}.` },
      { q: `Is ${treatmentName} safe?`, a: `When performed by a qualified dentist, ${treatmentName.toLowerCase()} is generally safe. Modern techniques and safety protocols minimize risks.` },
    ],
    [
      { q: `How do I know if I need ${treatmentName}?`, a: `During your dental examination, your dentist will evaluate your oral health and recommend ${treatmentName.toLowerCase()} if it's appropriate for your needs.` },
      { q: `What's the success rate of ${treatmentName}?`, a: `Success rates vary by procedure and individual circumstances. Your dentist can provide specific success rate information during your consultation.` },
      { q: `Can I get ${treatmentName} without a referral?`, a: `Many dentists see patients without a referral, but some specialists or insurance plans require one. Check with the office before booking ${treatmentName.toLowerCase()}.` },
      { q: `What's the first step for getting ${treatmentName}?`, a: `Schedule a consultation with a qualified dentist who offers ${treatmentName.toLowerCase()}. They will assess your needs and create a treatment plan.` },
    ],
    [
      { q: `Does ${treatmentName} require multiple visits?`, a: `Some ${treatmentName.toLowerCase()} procedures can be completed in one visit, while others require multiple appointments. Your dentist will outline the timeline.` },
      { q: `How long is the consultation for ${treatmentName}?`, a: `Initial consultations for ${treatmentName.toLowerCase()} typically last 30-60 minutes, allowing time for examination and treatment planning.` },
      { q: `What's the difference between ${treatmentName} options?`, a: `Different ${treatmentName.toLowerCase()} approaches vary in cost, duration, and results. Your dentist will explain the pros and cons of each option.` },
      { q: `Can I see before/after photos of ${treatmentName}?`, a: `Most dentists maintain portfolios of previous ${treatmentName.toLowerCase()} cases. Ask to see examples during your consultation.` },
    ],
    [
      { q: `What technology is used for ${treatmentName}?`, a: `Modern dental technology like digital imaging, lasers, and 3D scanning may be used for ${treatmentName.toLowerCase()} to improve precision and outcomes.` },
      { q: `How does ${treatmentName} improve oral health?`, a: `${treatmentName} addresses specific dental issues, improves function, and can enhance overall oral health when performed by qualified professionals.` },
      { q: `What's the ideal age for ${treatmentName}?`, a: `Suitability for ${treatmentName.toLowerCase()} depends on individual factors, not just age. Consult with a dentist to determine if it's appropriate for you.` },
      { q: `Can ${treatmentName} fix my dental issue completely?`, a: `Results of ${treatmentName.toLowerCase()} vary based on individual conditions. Your dentist can explain what to expect in your case.` },
    ],
    [
      { q: `What's the recovery process like after ${treatmentName}?`, a: `Recovery varies by procedure but typically includes rest, medication if needed, and following specific aftercare instructions from your dentist.` },
      { q: `How soon can I eat normally after ${treatmentName}?`, a: `Your dentist will provide specific eating guidelines. Some ${treatmentName.toLowerCase()} procedures allow immediate eating, while others require a modified diet temporarily.` },
      { q: `Will I need someone to drive me home after ${treatmentName}?`, a: `If sedation is used during ${treatmentName.toLowerCase()}, you'll need transportation. Discuss this with your dentist before the procedure.` },
      { q: `How do I manage discomfort after ${treatmentName}?`, a: `Your dentist may recommend over-the-counter pain relievers or prescribe medication. Follow their instructions for managing any post-procedure discomfort.` },
    ],
    [
      { q: `What happens if I delay ${treatmentName}?`, a: `Delaying ${treatmentName.toLowerCase()} may allow dental issues to worsen. Consult with your dentist to understand the implications of postponing treatment.` },
      { q: `Can I combine ${treatmentName} with other procedures?`, a: `Many patients combine ${treatmentName.toLowerCase()} with other dental procedures. Your dentist can create a comprehensive treatment plan.` },
      { q: `How do I maintain results after ${treatmentName}?`, a: `Follow your dentist's aftercare instructions, maintain good oral hygiene, and attend regular checkups to preserve your ${treatmentName.toLowerCase()} results.` },
      { q: `Is ${treatmentName} reversible?`, a: `Some ${treatmentName.toLowerCase()} procedures are reversible while others are permanent. Discuss this with your dentist to understand your options.` },
    ],
    [
      { q: `What are the risks of ${treatmentName}?`, a: `Risks vary by procedure type. Your dentist will explain potential risks and how they are minimized during ${treatmentName.toLowerCase()}.` },
      { q: `How do I choose the right dentist for ${treatmentName}?`, a: `Consider their experience, credentials, patient reviews, before/after work, and your comfort level during the consultation.` },
      { q: `What's included in the ${treatmentName} cost?`, a: `Costs typically include consultation, procedure, and follow-up visits. Ask for a detailed breakdown before proceeding with ${treatmentName.toLowerCase()}.` },
      { q: `Can I get financing for ${treatmentName}?`, a: `Many dental offices offer payment plans or work with financing companies. Inquire about options when discussing your ${treatmentName.toLowerCase()} treatment.` },
    ],
    [
      { q: `How do I know if ${treatmentName} is right for me?`, a: `A qualified dentist will evaluate your specific situation and recommend ${treatmentName.toLowerCase()} if it aligns with your dental goals and health needs.` },
      { q: `What's the consultation process for ${treatmentName}?`, a: `The consultation includes examination, discussion of goals, explanation of options, and creation of a personalized treatment plan for ${treatmentName.toLowerCase()}.` },
      { q: `Will ${treatmentName} improve my smile?`, a: `Many ${treatmentName.toLowerCase()} procedures enhance the appearance of your smile. Ask to see examples of similar cases during your consultation.` },
      { q: `How do I schedule ${treatmentName}?`, a: `Choose a practice from the directory and send an appointment request for ${treatmentName.toLowerCase()}, or call the office.` },
    ],
  ];
  const faqSetIndex = Math.abs((serviceSlug?.length || 0) * 11 + (treatmentName?.length || 0) * 3) % serviceFaqSets.length;
  const faqs = seoFaqs.length > 0 ? seoFaqs.map(f => ({ q: f.question, a: f.answer })) : serviceFaqSets[faqSetIndex];

  const relatedServices = (relatedTreatments || []).map(t => ({ name: t.name, slug: t.slug }));

  return (
    <PageLayout>
      <SEOHead
        title={seoContent?.meta_title || `${treatmentName} Dentists and Clinics | AppointPanda`}
        description={seoContent?.meta_description || `Browse dental practices for ${treatmentName.toLowerCase()} on AppointPanda. View practice profiles and request an appointment online.`}
        canonical={`/services/${serviceSlug}/`}
        keywords={[`${treatmentName}`, `${treatmentName} cost`, `${treatmentName} clinic`, 'dental treatment']}
        noindex={shouldNoIndex}
      />
      <StructuredData
        type="breadcrumb"
        items={[
          { name: "Home", url: "/" },
          { name: "Dental Services", url: "/services" },
          { name: treatmentName },
        ]}
      />
      <StructuredData
        type="service"
        name={treatmentName}
        description={treatment?.description || `Professional ${treatmentName} services`}
        url={`/services/${serviceSlug}/`}
        areaServed="United States"
      />
      <SyncStructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: `How to Get ${treatmentName} Treatment`,
          description: `Step-by-step guide to getting ${treatmentName} treatment: find providers, compare options, and request an appointment.`,
          step: [
            {
              '@type': 'HowToStep',
              name: 'Search for Providers',
              text: `Browse the directory by location and confirm that a practice provides ${treatmentName}.`,
            },
            {
              '@type': 'HowToStep',
              name: 'Compare Options',
              text: 'Compare services, location, and accepted insurance, and ask each practice about pricing and available appointment times.',
            },
            {
              '@type': 'HowToStep',
              name: 'Book Consultation',
              text: 'Request an initial consultation from the practice profile, or call the office.',
            },
            {
              '@type': 'HowToStep',
              name: 'Prepare for Treatment',
              text: 'Follow your provider\'s pre-treatment instructions. Ask questions about the procedure, recovery time, and aftercare during your consultation.',
            },
          ],
        }}
        id={`howto-${treatmentName}`}
      />
      <StructuredData
        type="faq"
        questions={faqs.map(f => ({ question: f.q, answer: f.a }))}
      />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-background via-emerald-light/30 to-background pt-6 pb-10">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div 
            className="absolute top-20 left-[10%] w-48 md:w-64 h-48 md:h-64 bg-foreground/5 rounded-full blur-3xl"
            animate={{ scale: [1, 1.1, 1], opacity: [0.05, 0.1, 0.05] }}
            transition={{ duration: 6, repeat: Infinity }}
          />
          <motion.div 
            className="absolute bottom-10 right-[15%] w-56 md:w-80 h-56 md:h-80 bg-primary/10 rounded-full blur-3xl"
            animate={{ scale: [1, 1.15, 1], opacity: [0.1, 0.15, 0.1] }}
            transition={{ duration: 8, repeat: Infinity, delay: 2 }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--foreground)/0.02)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--foreground)/0.02)_1px,transparent_1px)] bg-[size:40px_40px]" />
        </div>
        
        <div className="container relative z-10 px-4">
          <div className="flex justify-center mb-4">
            <Breadcrumbs items={breadcrumbs} />
          </div>
          
          <div className="max-w-3xl mx-auto text-center">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 bg-foreground/5 backdrop-blur-sm border border-foreground/10 rounded-full px-4 py-2 mb-4"
            >
              <Stethoscope className="h-4 w-4 text-emerald" />
              <span className="text-xs md:text-sm font-bold text-foreground/80">Dental Service</span>
            </motion.div>
            
            <motion.h1 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-foreground mb-3 px-2" 
              style={{ fontFamily: "'Nunito', sans-serif" }}
            >
              {treatmentName}
            </motion.h1>
            
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-base md:text-lg text-muted-foreground mb-6 max-w-2xl mx-auto px-2"
            >
              {treatment?.description || `Browse dental practices and request an appointment for ${treatmentName.toLowerCase()}.`}
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="max-w-xl md:max-w-2xl mx-auto mb-6"
            >
              <AISmartSearch variant="hero" />
            </motion.div>

          </div>
        </div>
      </section>

      {/* Related Services Quick Links */}
      {relatedServices.length > 0 && (
        <section className="py-4 bg-muted/30 border-y border-border">
          <div className="container px-4">
            <LocationQuickLinks
              variant="services"
              items={relatedServices}
              title="Related Dental Treatments"
            />
          </div>
        </section>
      )}

      {/* Main Content */}
      <Section size="lg">
        <div className="container px-4">
          <div className="max-w-5xl mx-auto space-y-8">
            {/* Dentist List Frame */}
            <DentistListFrame
              profiles={profiles || []}
              isLoading={profilesLoading || profiles === undefined}
              locationName="United States"
              emptyMessage="We're still adding practices for this service."
              maxHeight={700}
              initialCount={6}
            />

            {/* SEO Content Block */}
            <SEOContentBlock
              variant="service"
              locationName="United States"
              treatmentName={treatmentName}
              clinicCount={profiles?.length || 0}
              parsedContent={parsedContent}
              isLoading={isSeoContentPending}
            />
          </div>
        </div>
      </Section>

      {/* Find by State */}
      {states && states.length > 0 && (
        <Section size="lg" className="bg-muted/30">
          <div className="max-w-4xl mx-auto text-center">
            <span className="inline-block text-xs font-bold text-emerald uppercase tracking-widest mb-2">By Location</span>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
              {treatmentName} <span className="text-primary">By State</span>
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {states.slice(0, 9).map((state) => (
                <Link
                  key={state.id}
                  to={`/${state.slug}`}
                  className="group bg-card border border-border rounded-2xl p-5 hover:border-primary hover:shadow-lg transition-all text-left"
                >
                  <div className="flex items-center gap-3 mb-1">
                    <MapPin className="h-4 w-4 text-primary" />
                    <h3 className="font-bold text-foreground group-hover:text-primary transition-colors">
                      {state.name}
                    </h3>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {treatmentName} in {state.abbreviation}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </Section>
      )}

      {/* FAQ Section */}
      <Section size="lg">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <span className="inline-block text-xs font-bold text-primary uppercase tracking-widest mb-2">Have Questions?</span>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">
              Frequently Asked <span className="text-primary">Questions</span>
            </h2>
          </div>

          {/* Quick Answer for Featured Snippets */}
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
            <h3 className="font-bold text-slate-800 mb-2">Quick Answer</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Browse dental practices by location, confirm that they provide {treatmentName.toLowerCase()}, and request a consultation online or by phone.
            </p>
          </div>
          
          <Accordion type="single" collapsible className="space-y-3">
            {faqs.map((faq, i) => (
              <AccordionItem
                key={i}
                value={`faq-${i}`}
                className="bg-card border border-border rounded-2xl px-5 data-[state=open]:border-primary/30"
              >
                <AccordionTrigger className="text-left font-bold hover:no-underline py-4 text-sm md:text-base">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-4 text-sm">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </Section>
    </PageLayout>
  );
};

export default ServicePage;
