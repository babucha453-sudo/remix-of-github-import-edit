import ClaimProfilePage from "@/pages/ClaimProfilePage";
import { SEOHead } from "@/components/seo/SEOHead";

export default function ClaimProfileRoute() {
  return (
    <>
      <SEOHead
        title="Claim Your Dental Practice Listing"
        description="Find your practice, show that you represent it, then correct your details, set opening hours and handle appointment requests."
        canonical="/claim-profile"
      />
      <ClaimProfilePage />
    </>
  );
}
