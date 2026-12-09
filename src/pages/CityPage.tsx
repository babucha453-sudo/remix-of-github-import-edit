import { useState as useReactState, useMemo } from "react";
import { useParams, Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { PageLayout } from "@/components/layout/PageLayout";
import { Section } from "@/components/layout/Section";
import { SearchBox } from "@/components/SearchBox";
import { BudgetFilterSidebar, useBudgetFilters } from "@/components/filters";
import { DentistListFrame, LocationQuickLinks } from "@/components/location";
import { SEOContentBlock } from "@/components/seo/SEOContentBlock";
import { PageIntroSection } from "@/components/seo/PageIntroSection";
import { GeographicLinkBlock } from "@/components/seo/GeographicLinkBlock";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SEOHead } from "@/components/seo/SEOHead";
import { SyncStructuredData } from "@/components/seo/SyncStructuredData";
import { InternalLinkBlock, generateCityInternalLinks } from "@/components/seo/InternalLinkBlock";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { useCity, useState as useStateData, useCitiesByStateSlug } from "@/hooks/useLocations";
import { useSeoPageContent, parseMarkdownContent, parseFaqFromContent } from "@/hooks/useSeoPageContent";
import { usePrerenderReady } from "@/hooks/usePrerenderReady";
import { usePinnedProfiles, sortWithPinnedFirst, useTopDentists } from "@/hooks/usePinnedProfiles";
import { normalizeStateSlug } from "@/lib/slug/normalizeStateSlug";
import { DentistFinderMap, DentistFinderCard, DentistFinderProfile } from "@/components/finder";
import NotFound from "./NotFound";
import {
  Star,
  Stethoscope,
  SlidersHorizontal,
  MapPin,
  Search,
  ChevronRight,
  Phone,
  CheckCircle2,
  ArrowRight
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const MIN_DENTIST_COUNT = 2; // noindex pages with fewer than 2 dentists

interface CityPageProps {
  initialState?: any;
  initialCity?: any;
}

const CityPage = ({ initialState, initialCity }: CityPageProps) => {
  const { stateSlug, citySlug } = useParams();
  const navigate = useNavigate();
  const normalizedStateSlug = normalizeStateSlug(stateSlug);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useReactState(false);
  const { filters, setFilters } = useBudgetFilters();
  const [highlightedProfileId, setHighlightedProfileId] = useReactState<string | null>(null);
  
  // Hero search state
  const [searchLocation, setSearchLocation] = useReactState("");
  const [searchTreatment, setSearchTreatment] = useReactState("");

  // Use initial data from SSR if available, otherwise fetch client-side
  const { data: state, isLoading: stateLoading } = useStateData(normalizedStateSlug || '', initialState);
  const { data: city, isLoading: cityLoading } = useCity(citySlug || '', normalizedStateSlug || '', initialCity);

  // Fetch SEO content from seo_pages table
  const seoSlug = `${normalizedStateSlug || ''}/${citySlug || ''}`;
  const { data: seoContent, isLoading: seoContentLoading, isFetching: seoContentFetching } = useSeoPageContent(seoSlug);

  // IMPORTANT: Don't hide content during background refetches - only show loading state when no data exists
  const isSeoContentPending = !seoContent && (seoContentLoading || seoContentFetching);

  // Fetch pinned profiles for this city page
  const { data: pinnedProfiles } = usePinnedProfiles('city', normalizedStateSlug, citySlug);
  
  // Fetch top dentists for this city
  const { data: topDentistIds } = useTopDentists(city?.id);

  // Fetch TOTAL clinic count for this city (for SEO content - not limited)
  const { data: totalClinicCount } = useQuery({
    queryKey: ['city-clinic-count', city?.id],
    queryFn: async () => {
      if (!city) return 0;
      const { count, error } = await supabase
        .from('clinics')
        .select('id', { count: 'exact', head: true })
        .eq('city_id', city.id)
        .eq('is_active', true);
      if (error) return 0;
      return count || 0;
    },
    enabled: !!city,
  });

  // Fetch profiles for this city (limited for display)
  const { data: rawProfiles, isLoading: profilesLoading, isError: profilesError } = useQuery({
    queryKey: ['city-profiles', citySlug, pinnedProfiles?.map(p => p.id).join(',')],
    queryFn: async () => {
      if (!city) return [];

      const pinnedIds = (pinnedProfiles || []).map(p => p.id);

      const { data: clinics, error } = await supabase
        .from('clinics')
        .select(`
          id, name, slug, description, cover_image_url, rating, review_count,
          address, phone, verification_status, claim_status, latitude, longitude,
          city:cities(name, slug, state:states(name, abbreviation))
        `)
        .eq('city_id', city.id)
        .eq('is_active', true)
        .order('rating', { ascending: false })
        .limit(50);

      if (error) throw error;

      const resultIds = new Set((clinics || []).map(c => c.id));
      const missingPinnedIds = pinnedIds.filter(id => !resultIds.has(id));

      let pinnedClinics: any[] = [];
      if (missingPinnedIds.length > 0) {
        const { data: extraPinned } = await supabase
          .from('clinics')
          .select(`
            id, name, slug, description, cover_image_url, rating, review_count,
            address, phone, verification_status, claim_status,
            city:cities(name, slug, state:states(name, abbreviation))
          `)
          .in('id', missingPinnedIds)
          .eq('is_active', true);
        pinnedClinics = extraPinned || [];
      }

      const seenIds = new Set<string>();
      const allClinics = [...(clinics || []), ...pinnedClinics].filter(c => {
        if (seenIds.has(c.id)) return false;
        seenIds.add(c.id);
        return true;
      });

      return allClinics.map(c => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        type: 'clinic' as const,
        specialty: 'Dental Clinic',
        location: c.city ? `${c.city.name}, ${c.city.state?.abbreviation || ''}` : '',
        address: c.address || undefined,
        phone: c.phone || undefined,
        latitude: c.latitude || undefined,
        longitude: c.longitude || undefined,
        rating: c.rating || 0,
        reviewCount: c.review_count || 0,
        image: c.cover_image_url,
        isVerified: c.verification_status === 'verified',
        isClaimed: c.claim_status === 'claimed',
        isPinned: false,
      }));
    },
    enabled: !!city,
  });

  // Sort profiles with pinned ones first and apply filters
  const filteredProfiles = useMemo(() => {
    if (!rawProfiles) return [];
    const sorted = sortWithPinnedFirst(rawProfiles, pinnedProfiles || [], topDentistIds || []);
    const pinnedIds = new Set((pinnedProfiles || []).map(p => p.id));
    const topSet = new Set(topDentistIds || []);
    let result = sorted.map(p => ({ 
      ...p, 
      isPinned: pinnedIds.has(p.id),
      isTopDentist: topSet.has(p.id)
    }));

    if (filters.minRating > 0) {
      result = result.filter(p => (p.rating || 0) >= filters.minRating);
    }
    if (filters.verifiedOnly) {
      result = result.filter(p => p.isVerified);
    }

    return result;
  }, [rawProfiles, pinnedProfiles, topDentistIds, filters]);

  const profiles = filteredProfiles;

  // Fetch treatments
  const { data: treatments, isLoading: treatmentsLoading } = useQuery({
    queryKey: ["treatments"],
    queryFn: async () => {
      const { data } = await supabase
        .from("treatments")
        .select("*")
        .eq("is_active", true)
        .order("display_order")
        .limit(8);
      return data || [];
    },
  });

  // Fetch nearby cities for internal linking
  const { data: nearbyCities, isLoading: nearbyCitiesLoading } = useCitiesByStateSlug(normalizedStateSlug || '');

  // Signal prerender when ALL SEO-critical data loads
  // Includes: location data, profiles (for listings), treatments, nearby cities (internal links), and SEO content
  const isDataReady = !stateLoading && !cityLoading && !profilesLoading && !treatmentsLoading && !nearbyCitiesLoading && !seoContentLoading && !seoContentFetching;
  usePrerenderReady(isDataReady, { delay: 600 });

  if (!stateSlug || !citySlug) {
    return <NotFound />;
  }

  // Redirect legacy full-name state slugs to canonical abbreviation slugs
  // e.g., /california/los-angeles -> /ca/los-angeles
  const stateAbbrev = Object.entries({
    california: "ca",
    massachusetts: "ma",
    connecticut: "ct",
    "new-jersey": "nj",
  }).find(([full]) => full === stateSlug)?.[1];

  if (stateSlug && stateAbbrev && stateSlug === normalizedStateSlug) {
    return <Navigate to={`/${stateAbbrev}/${citySlug}/`} replace />;
  }

  if (stateSlug === "clinic") {
    return <Navigate to={`/clinic/${citySlug}/`} replace />;
  }
  if (stateSlug === "dentist") {
    return <Navigate to={`/dentist/${citySlug}/`} replace />;
  }

  if (stateLoading || cityLoading) {
    return (
      <PageLayout>
        <div className="container py-12">
          <Skeleton className="h-12 w-64 mb-4" />
          <Skeleton className="h-6 w-96" />
        </div>
      </PageLayout>
    );
  }

  if (!state || !city) {
    return <NotFound />;
  }

  const cityName = city.name;
  const stateName = state.name;
  const stateAbbr = state.abbreviation;
  const locationDisplay = `${cityName}, ${stateAbbr}`;

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: stateName, href: `/${stateSlug}/` },
    { label: cityName },
  ];

  // Parse SEO content
  const parsedContent = seoContent?.content ? parseMarkdownContent(seoContent.content) : null;
  // Use dedicated faqs column first, fallback to parsing from content for legacy pages
  const seoFaqs = seoContent?.faqs && Array.isArray(seoContent.faqs) && seoContent.faqs.length > 0
    ? seoContent.faqs
    : seoContent?.content ? parseFaqFromContent(seoContent.content) : [];

  const clinicCount = totalClinicCount || profiles.length;
  const pageTitle = seoContent?.meta_title || `Dentists in ${cityName}, ${stateAbbr} | AppointPanda`;
  const pageDescription = seoContent?.meta_description || `Browse dentists and dental clinics in ${cityName}, ${stateName}. View practice profiles and request an appointment online.`;
  const pageH1 = seoContent?.h1 || `Dentists in ${locationDisplay}`;

  const cityFaqSets = [
    [
      { q: `How do I find a good dentist in ${cityName}?`, a: `Browse the dentists listed for ${cityName}. Compare services, ratings where shown, and specializations that match your needs.` },
      { q: `How can I check a dentist's license in ${cityName}?`, a: `Dental licenses are issued by state dental boards. You can look up a dentist on the ${stateName} dental board website.` },
      { q: `How much does dental treatment cost in ${cityName}?`, a: `Costs depend on the treatment, the practice, and your insurance. Ask the office for a written estimate before treatment.` },
      { q: `Can I book emergency dental appointments in ${cityName}?`, a: `Some offices accept same-day emergencies. Call the practice to ask about current availability.` },
    ],
    [
      { q: `What dental services are available in ${cityName}?`, a: `Services vary by practice and can include preventive care, cosmetic dentistry, orthodontics, and emergency treatment.` },
      { q: `Does dental insurance cover treatments in ${cityName}?`, a: `Coverage depends on your plan and the practice. Check with your insurer and the office before booking.` },
      { q: `What is the average cost of a dental cleaning in ${cityName}?`, a: `Prices vary by practice and insurance coverage. Ask the office for its current fee before booking.` },
      { q: `How do I choose the right dentist in ${cityName}?`, a: `Consider license status, services offered, insurance accepted, location, and appointment availability.` },
    ],
    [
      { q: `What should I expect during my first dental visit in ${cityName}?`, a: `Your first visit typically includes an examination, X-rays if needed, and a discussion of your oral health goals with the dentist.` },
      { q: `Are there affordable dental options in ${cityName}?`, a: `Some practices offer payment plans or membership plans. Ask the office what is available, with or without insurance.` },
      { q: `How often should I visit a dentist in ${cityName}?`, a: `Many people visit twice a year for checkups and cleanings. Your dentist can recommend the right interval for you.` },
    ],
    [
      { q: `What's the best way to compare dentists in ${cityName}?`, a: `Compare listings by services, location, and ratings where shown, then contact the practice with your questions.` },
      { q: `Do dentists in ${cityName} offer Saturday appointments?`, a: `Some dental offices offer weekend hours. Call the practice to check.` },
      { q: `How do I find a dentist who accepts my insurance in ${cityName}?`, a: `Ask your insurer for its list of participating dental offices, and confirm with the practice before booking.` },
      { q: `What are the most popular dental treatments in ${cityName}?`, a: `Common treatments in ${cityName} include teeth cleaning, whitening, fillings, crowns, braces, and dental implants.` },
    ],
    [
      { q: `Can I get a second opinion from another dentist in ${cityName}?`, a: `Absolutely. Browse multiple dentist profiles and schedule consultations to compare diagnoses and treatment recommendations in ${cityName}.` },
      { q: `What's the average wait time for dental appointments in ${cityName}?`, a: `Wait times vary by practice and procedure. Call the office to ask about its next opening.` },
      { q: `Are there dental schools in ${cityName} that offer affordable care?`, a: `${cityName} may have dental schools that provide treatment at reduced costs by supervised students. Contact local dental schools for options.` },
      { q: `How do I find a pediatric dentist for my child in ${cityName}?`, a: `Search for dentists with pediatric specialization or family dentistry. Look for those who create a comfortable environment for children.` },
    ],
    [
      { q: `Do dental offices in ${cityName} offer payment plans?`, a: `Some offices offer payment plans or third-party financing. Ask the practice what is available.` },
      { q: `What's the process for booking a dental appointment in ${cityName}?`, a: `Choose a practice and send an appointment request from its profile, or call the office. The practice confirms the time.` },
      { q: `Are there emergency dental clinics in ${cityName}?`, a: `Some dental offices accept emergency cases. Call ahead to confirm they can see you.` },
      { q: `How do I know if a dentist in ${cityName} is experienced?`, a: `Check their years of practice, patient reviews, before/after photos for cosmetic procedures, and any specialized certifications.` },
    ],
    [
      { q: `Can I find cosmetic dentists in ${cityName}?`, a: `Some dental offices offer cosmetic procedures like veneers, whitening, and smile makeovers. Check each practice\'s services.` },
      { q: `What's the cost of dental implants in ${cityName}?`, a: `Implant prices depend on the practice, materials, and your needs. Ask for a written estimate after an exam.` },
      { q: `Do orthodontists in ${cityName} offer Invisalign?`, a: `Some orthodontists and dentists provide Invisalign and other clear aligners. Ask the office.` },
      { q: `How do I find a dentist who specializes in sedation dentistry in ${cityName}?`, a: `Search for "sedation dentist" or call dental offices to ask about their anxiety management options.` },
    ],
    [
      { q: `What should I look for in reviews of dentists in ${cityName}?`, a: `Focus on comments about staff friendliness, wait times, treatment outcomes, pricing transparency, and overall experience.` },
      { q: `Are there multilingual dentists in ${cityName}?`, a: `Some ${cityName} dental offices have multilingual staff. Use our search or call clinics to check language capabilities.` },
      { q: `How do I schedule a consultation in ${cityName}?`, a: `Send an appointment request from a listing or call the office, and ask whether there is a consultation fee.` },
      { q: `What questions should I ask during my dental consultation in ${cityName}?`, a: `Ask about their experience with your specific needs, treatment options, costs, payment plans, and expected outcomes.` },
    ],
    [
      { q: `Can I get my teeth whitened at any dental office in ${cityName}?`, a: `Not every office offers whitening. Check the listing or call ahead.` },
      { q: `How do I find an oral surgeon in ${cityName}?`, a: `Search for oral surgeons or use our filter to find dental specialists. Your general dentist can also provide a referral.` },
      { q: `What's the difference between a dentist and orthodontist in ${cityName}?`, a: `Dentists handle general and cosmetic care. Orthodontists specialize in teeth alignment and bite correction, including braces and aligners.` },
      { q: `Do dental offices in ${cityName} use modern technology?`, a: `Equipment varies by practice. Ask the office about the technology it uses.` },
    ],
    [
      { q: `How do I handle dental anxiety when visiting a dentist in ${cityName}?`, a: `Look for dentists who offer sedation options, bring music or a friend, schedule morning appointments, and communicate your fears upfront.` },
      { q: `Can I get a dental cleaning without insurance in ${cityName}?`, a: `Yes, you can pay out of pocket. Ask the office about its fee and any membership plan.` },
      { q: `What's the best way to maintain my dental health between visits to ${cityName}?`, a: `Brush twice daily, floss daily, limit sugary foods, avoid tobacco, and follow any specific care instructions from your ${cityName} dentist.` },
      { q: `How do I know if I need to see a dentist urgently in ${cityName}?`, a: `Seek immediate care for severe pain, bleeding, swelling, knocked-out teeth, or signs of infection. Otherwise, schedule a regular visit.` },
    ],
  ];
  const faqSetIndex = Math.abs((citySlug?.length || 0) * 13 + (normalizedStateSlug?.length || 0) * 7) % cityFaqSets.length;
  const faqs = seoFaqs.length > 0 ? seoFaqs.map(f => ({ q: f.question, a: f.answer })) : cityFaqSets[faqSetIndex];

  // Only noindex once listings have actually loaded (never during server render)
  const shouldNoIndex = rawProfiles !== undefined && rawProfiles.length < MIN_DENTIST_COUNT;

  const popularTreatments = (treatments || []).map(t => ({ name: t.name, slug: t.slug }));
  const nearbyLocations = (nearbyCities || [])
    .filter(c => c.slug !== citySlug)
    .slice(0, 6)
    .map(c => ({ name: c.name, slug: c.slug }));

  const hasActiveFilters = filters.maxBudget !== null || filters.minRating > 0 || filters.verifiedOnly;

  return (
    <PageLayout>
      <SEOHead
        title={pageTitle}
        description={pageDescription}
        canonical={`/${stateSlug}/${citySlug}/`}
        keywords={[`dentists ${cityName}`, `dental clinics ${cityName} ${stateAbbr}`, `dentist ${cityName}`]}
        noindex={shouldNoIndex}
      />
      {/* Synchronous JSON-LD structured data for SEO */}
      <SyncStructuredData
        data={[
          {
            type: 'breadcrumb',
            items: [
              { name: 'Home', url: '/' },
              { name: stateName, url: `/${stateSlug}/` },
              { name: cityName, url: `/${stateSlug}/${citySlug}/` },
            ],
          },
          {
            type: 'faq',
            questions: faqs.map(f => ({ question: f.q, answer: f.a })),
          },
          {
            type: 'itemList',
            name: `Dentists in ${cityName}, ${stateAbbr}`,
            description: `Dental clinics and dentists in ${cityName}`,
            items: (profiles || []).slice(0, 10).map((p, i) => ({
              name: p.name,
              url: `/clinic/${p.slug}/`,
              position: i + 1,
              image: p.image,
            })),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'Place',
            name: `${cityName}, ${stateAbbr}`,
            ...(city.latitude && city.longitude
              ? { geo: { '@type': 'GeoCoordinates', latitude: city.latitude, longitude: city.longitude } }
              : {}),
            address: {
              '@type': 'PostalAddress',
              addressLocality: cityName,
              addressRegion: stateAbbr,
              addressCountry: 'US',
            },
          },
        ]}
        id="city-page-schema"
      />

      {/* Hero Section - Redesigned to match HomeV2 emerald theme */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 min-h-[60vh] flex items-center">
        {/* Dynamic Background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div 
            className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full max-md:hidden"
            style={{ background: 'radial-gradient(circle, rgba(16, 185, 129, 0.3) 0%, transparent 70%)' }}
            animate={{ scale: [1, 1.2, 1], x: [0, 50, 0] }}
            transition={{ duration: 8, repeat: Infinity }}
          />
          <motion.div 
            className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] rounded-full max-md:hidden"
            style={{ background: 'radial-gradient(circle, rgba(6, 95, 70, 0.4) 0%, transparent 70%)' }}
            animate={{ scale: [1.2, 1, 1.2], y: [0, 30, 0] }}
            transition={{ duration: 10, repeat: Infinity, delay: 1 }}
          />
          <div className="absolute inset-0 opacity-[0.02]" style={{ 
            backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)',
            backgroundSize: '50px 50px' 
          }} />
        </div>

        <div className="container relative z-10 px-4 py-16">
          <div className="max-w-4xl mx-auto text-center">
            {/* Badge */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-center mb-8"
            >
              <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-500/30 rounded-full px-5 py-2">
                <Stethoscope className="h-4 w-4 text-emerald-400" />
                <span className="text-sm font-semibold text-emerald-100">Dental Directory</span>
              </div>
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-4 tracking-tight"
            >
              Find Dentists in <br className="sm:hidden" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400">{cityName}</span>, {stateAbbr}
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-lg md:text-xl text-slate-300 mb-8 max-w-2xl mx-auto"
            >
              Browse dental practices in {cityName}, view their profiles, and request an appointment online.
            </motion.p>

            {/* Search Bar - Matching HomeV2 */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="max-w-3xl mx-auto mb-8"
            >
              <div className="bg-white rounded-2xl shadow-2xl shadow-black/30 overflow-hidden">
                <div className="grid md:grid-cols-12">
                  <div className="md:col-span-5 relative border-b md:border-b-0 md:border-r border-gray-100">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                      <MapPin className="h-5 w-5 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      value={searchLocation}
                      onChange={(e) => setSearchLocation(e.target.value)}
                      placeholder="City or Zip Code"
                      className="w-full h-16 pl-12 pr-4 text-base text-gray-900 placeholder:text-gray-400 border-0 focus:ring-0 focus:outline-none bg-transparent"
                    />
                  </div>
                  <div className="md:col-span-5 relative border-b md:border-b-0 border-gray-100">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
                      <Search className="h-5 w-5 text-slate-400" />
                    </div>
                    <select 
                      value={searchTreatment}
                      onChange={(e) => setSearchTreatment(e.target.value)}
                      className="w-full h-16 pl-12 pr-10 text-base text-gray-900 border-0 focus:ring-0 focus:outline-none bg-transparent appearance-none cursor-pointer"
                    >
                      <option value="">Any Treatment</option>
                      {treatments?.map((t) => (
                        <option key={t.id} value={t.slug}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2 bg-emerald-500 hover:bg-emerald-600 transition-colors">
                    <Button 
                      onClick={() => {
                        if (searchTreatment) {
                          navigate(`/${stateSlug}/${citySlug}/${searchTreatment}`);
                        } else if (searchLocation) {
                          navigate(`/${stateSlug}/${searchLocation}`);
                        } else {
                          navigate(`/${stateSlug}/${citySlug}/`);
                        }
                      }}
                      className="w-full h-16 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-none text-lg"
                    >
                      <Search className="h-5 w-5" />
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Quick Links */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="flex flex-wrap justify-center gap-3 mt-6"
            >
              <span className="text-slate-400 text-sm">Popular in {cityName}:</span>
              <a href={`/search?city=${citySlug}&treatment=teeth-cleaning`} className="text-emerald-300 hover:text-white text-sm font-medium transition-colors">Teeth Cleaning</a>
              <span className="text-slate-600">•</span>
              <a href={`/search?city=${citySlug}&treatment=teeth-whitening`} className="text-emerald-300 hover:text-white text-sm font-medium transition-colors">Whitening</a>
              <span className="text-slate-600">•</span>
              <a href={`/search?city=${citySlug}&treatment=invisalign`} className="text-emerald-300 hover:text-white text-sm font-medium transition-colors">Invisalign</a>
              <span className="text-slate-600">•</span>
              <a href={`/search?city=${citySlug}&treatment=dental-implants`} className="text-emerald-300 hover:text-white text-sm font-medium transition-colors">Implants</a>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Page Intro Section - CMS Content */}
      <section className="py-12 bg-slate-50">
        <div className="container px-4">
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-3xl p-8 md:p-10 shadow-lg border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center">
                  <Stethoscope className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">
                    About Dental Care in {cityName}
                  </h2>
                  <p className="text-slate-500 text-sm">Your guide to finding a dentist</p>
                </div>
              </div>
              <div className="prose prose-slate max-w-none">
                <p className="text-lg text-slate-600 leading-relaxed">
                  {parsedContent?.sections?.[0]?.content || `Browse dental practices in ${cityName}, covering general dentistry, cosmetic procedures, orthodontics, and more. Services vary by practice.`}
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {popularTreatments.slice(0, 4).map((treatment, i) => (
                  <a
                    key={i}
                    href={`/${stateSlug}/${citySlug}/${treatment.slug}`}
                    className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium hover:bg-emerald-100 transition-colors"
                  >
                    {treatment.name}
                  </a>
                ))}
              </div>

              {/* Quick Answer for Featured Snippets */}
              <div className="mt-6 p-5 bg-emerald-50 border border-emerald-200 rounded-xl">
                <h3 className="font-bold text-slate-800 mb-2">Quick Answer</h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  To find a dentist in {cityName}, browse the listings, compare services and ratings where shown, confirm your insurance with the office, and request an appointment online or by phone.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Dentists + SEO Content */}
      <div className="py-16 md:py-20">
        <div className="container px-4">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
              <div className="lg:hidden">
                <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
                  <SheetTrigger asChild>
                    <Button variant="outline" className="w-full rounded-xl font-bold gap-2">
                      <SlidersHorizontal className="h-4 w-4" />
                      Filters
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-[320px] p-0">
                    <SheetHeader className="p-4 border-b">
                      <SheetTitle>Filter Results</SheetTitle>
                    </SheetHeader>
                    <div className="overflow-y-auto max-h-[calc(100vh-80px)]">
                      <BudgetFilterSidebar
                        filters={filters}
                        onFiltersChange={setFilters}
                        availableServices={treatments?.map(t => ({ id: t.id, name: t.name, slug: t.slug })) || []}
                        locationName={cityName}
                        totalResults={profiles?.length || 0}
                        className="border-0 rounded-none shadow-none"
                      />
                    </div>
                  </SheetContent>
                </Sheet>
              </div>

              <aside className="hidden lg:block w-72 shrink-0">
                <div className="sticky top-24 space-y-4">
                  <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-5 text-white">
                    <div className="flex items-center gap-2 mb-1">
                      <SlidersHorizontal className="h-5 w-5" />
                      <h3 className="font-bold text-lg">Filters</h3>
                    </div>
                    <p className="text-emerald-100 text-sm">{rawProfiles === undefined ? "Refine your results" : `${profiles.length} dentists found`}</p>
                  </div>
                  <BudgetFilterSidebar
                    filters={filters}
                    onFiltersChange={setFilters}
                    availableServices={treatments?.map(t => ({ id: t.id, name: t.name, slug: t.slug })) || []}
                    locationName={cityName}
                    totalResults={profiles?.length || 0}
                  />
                </div>
              </aside>

              <div className="flex-1 min-w-0 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800">
                      Dentists in {cityName}
                    </h2>
                    {clinicCount > 0 && (
                      <p className="text-slate-500 mt-1">
                        {clinicCount} dental {clinicCount === 1 ? "clinic" : "clinics"} listed
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-500">Sort by:</span>
                    <select className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white">
                      <option>Top Rated</option>
                      <option>Most Reviews</option>
                      <option>Nearest</option>
                    </select>
                  </div>
                </div>

                <DentistListFrame
                  profiles={profiles}
                  isLoading={profilesLoading || (rawProfiles === undefined && !profilesError)}
                  locationName={cityName}
                  hasActiveFilters={hasActiveFilters}
                  onClearFilters={() => setFilters({ maxBudget: null, minRating: 0, verifiedOnly: false, selectedServices: [] })}
                  maxHeight={700}
                  initialCount={6}
                />

                {profiles && profiles.filter((p: any) => p.latitude && p.longitude).length > 0 && (
                  <div className="mt-8 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                    <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-5 w-5 text-emerald-600" />
                        <h3 className="text-lg font-bold text-slate-800">Interactive Map</h3>
                        <span className="text-sm font-normal text-slate-500">
                          ({profiles.filter((p: any) => p.latitude && p.longitude).length} dentists)
                        </span>
                      </div>
                      {profiles.some((p: any) => p.isVerified) && (
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          <span>Verified listing</span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col lg:flex-row">
                      <div className="lg:flex-[2]">
                        <DentistFinderMap
                          className="h-[300px] md:h-[400px] lg:h-[550px]"
                          markers={profiles
                            .filter((p: any) => p.latitude != null && p.longitude != null)
                            .map((p: any) => ({
                              id: p.id,
                              name: p.name,
                              slug: p.slug,
                              latitude: Number(p.latitude),
                              longitude: Number(p.longitude),
                              address: p.address,
                              rating: p.rating,
                              isVerified: p.isVerified,
                              hasBookNow: p.claim_status === 'claimed'
                            }))}
                          highlightedId={highlightedProfileId || undefined}
                          onMarkerClick={(marker) => setHighlightedProfileId(marker.id)}
                        />
                      </div>
                      <div className="lg:w-[380px] bg-white border-t lg:border-t-0 lg:border-l border-slate-200 max-h-[400px] lg:max-h-[550px] overflow-y-auto">
                        <div className="sticky top-0 p-3 border-b border-slate-100 bg-white z-10">
                          <p className="font-semibold text-slate-800 text-sm">
                            {profiles.filter((p: any) => p.latitude && p.longitude).length} dentists with location
                          </p>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {profiles
                            .filter((p: any) => p.latitude && p.longitude)
                            .map((profile: any) => (
                              <a
                                key={profile.id}
                                href={`/clinic/${profile.slug}`}
                                className={`block p-4 text-left transition-all hover:bg-slate-50 ${
                                  highlightedProfileId === profile.id ? "bg-emerald-50" : ""
                                }`}
                              >
                                <div className="flex items-start gap-3">
                                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                    profile.isVerified ? "bg-emerald-100" : "bg-slate-100"
                                  }`}>
                                    <MapPin className={`h-5 w-5 ${
                                      profile.isVerified ? "text-emerald-600" : "text-slate-400"
                                    }`} />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <p className="font-semibold text-slate-800 text-sm truncate">{profile.name}</p>
                                      {profile.isVerified && (
                                        <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-500 truncate">{profile.address || profile.location}</p>
                                    <div className="flex items-center gap-3 mt-2">
                                      {profile.rating > 0 && (
                                        <div className="flex items-center gap-1 text-amber-500">
                                          <Star className="h-3 w-3 fill-current" />
                                          <span className="text-xs font-semibold">{profile.rating.toFixed(1)}</span>
                                        </div>
                                      )}
                                      {profile.phone && (
                                        <div className="flex items-center gap-1 text-slate-400">
                                          <Phone className="h-3 w-3" />
                                          <span className="text-xs">Call</span>
                                        </div>
                                      )}
                                      <span className="text-xs text-emerald-600 flex items-center gap-1 ml-auto">
                                        View Profile
                                        <ChevronRight className="h-3 w-3" />
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </a>
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {nearbyLocations.length > 0 && (
                  <div className="mt-8">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <MapPin className="h-5 w-5 text-emerald-600" />
                        Nearby Cities
                      </h3>
                      <a href={`/${stateSlug}/`} className="text-sm text-emerald-600 font-medium hover:text-emerald-700 flex items-center gap-1">
                        View all cities in {stateName}
                        <ArrowRight className="h-4 w-4" />
                      </a>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {nearbyLocations.slice(0, 8).map((city) => (
                        <a
                          key={city.slug}
                          href={`/${stateSlug}/${city.slug}/`}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg hover:border-emerald-300 hover:bg-emerald-50 transition-all group"
                        >
                          <MapPin className="h-3 w-3 text-emerald-500 shrink-0" />
                          <span className="font-medium text-xs text-slate-700 group-hover:text-emerald-700 whitespace-nowrap">
                            {city.name}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="py-16 md:py-24 bg-slate-900">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-500/30 rounded-full px-4 py-1.5 mb-4">
              <Stethoscope className="h-4 w-4 text-emerald-400" />
              <span className="text-sm font-semibold text-emerald-300">Need Help?</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Frequently Asked <span className="text-emerald-400">Questions</span>
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Find answers about finding and booking dental appointments in {cityName}
            </p>
          </div>

          {/* Quick Answer for Featured Snippets */}
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
            <h3 className="font-bold text-slate-800 mb-2">Quick Answer</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Browse dentists in {cityName}, compare their services, and request an appointment online or by phone.
            </p>
          </div>

          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, i) => (
              <AccordionItem
                key={i}
                value={`faq-${i}`}
                className="bg-white/5 border border-white/10 rounded-2xl data-[state=open]:border-emerald-500/50 data-[state=open]:bg-white/10"
              >
                <AccordionTrigger className="text-left font-semibold hover:no-underline px-6 py-5 text-slate-100 hover:text-white">
                  <span className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 text-sm font-bold">
                      {i + 1}
                    </span>
                    {faq.q}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-5 text-slate-300 leading-relaxed">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </PageLayout>
  );
};

export default CityPage;

