import { isDentalListing } from '@/dir/listing';
import type { GetStaticPaths, GetStaticProps } from 'next';
import Link from 'next/link';
import { SEOHead } from '@/components/seo/SEOHead';
import { Booking, type BookingProps } from '@/dir/Booking';
import { db, getHoursFor } from '@/dir/data';

export default function BookPage(props: BookingProps) {
  const { clinic } = props;
  return (
    <div className="x-page">
      <SEOHead title={`Request an appointment at ${clinic.name}`} description={`Send an appointment request for ${clinic.name} or find its phone number.`} noindex />
      <div className="x-wrap">
        <div className="x-top">
          <Link href={`/clinic/${clinic.slug}`} prefetch={false} className="x-btn ghost">← Back</Link>
          <Link href="/" prefetch={false} className="x-logo">AppointPanda</Link>
        </div>
        <main>
          <Booking key={clinic.id} {...props} />
        </main>
        <div style={{ height: 40 }} />
      </div>
    </div>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps: GetStaticProps<BookingProps> = async ({ params }) => {
  const id = String(params?.clinicId);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return { notFound: true };
  const [[clinic], hours, treatments] = await Promise.all([
    db(`clinics?select=id,name,slug,address,phone,claim_status&id=eq.${id}&is_active=eq.true&limit=1`),
    getHoursFor([id]),
    db('treatments?select=id,slug,name&is_active=eq.true&order=display_order'),
  ]);
  if (!clinic || !isDentalListing(clinic.name)) return { notFound: true, revalidate: 3600 };
  return {
    props: {
      clinic: { id: clinic.id, name: clinic.name.trim(), slug: clinic.slug, address: clinic.address ?? null, phone: clinic.phone ?? null, claimed: clinic.claim_status === 'claimed' },
      week: hours.get(id) ?? null,
      treatments,
    },
    revalidate: 3600,
  };
};
