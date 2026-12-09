import { ONLINE_REQUESTS } from '@/dir/flags';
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
      <SEOHead
        title={ONLINE_REQUESTS ? `Request an appointment at ${clinic.name}` : `Call ${clinic.name} to book`}
        description={`How to book with ${clinic.name}, and its phone number.`}
        noindex
      />
      <div className="x-wrap">
        <div className="x-top">
          <Link href={`/clinic/${clinic.slug}`} prefetch={false} className="x-btn ghost">← Back</Link>
          <Link href="/" prefetch={false} className="x-logo">AppointPanda</Link>
        </div>
        <main>
          {ONLINE_REQUESTS ? <Booking key={clinic.id} {...props} /> : (
            <div className="x-done x-card">
              <h1>Call to book</h1>
              <p>Online appointment requests are paused for now. Please phone the office to arrange your visit.</p>
              <p><strong>{clinic.name}</strong>{clinic.address && <><br />{clinic.address}</>}</p>
              <p className="x-chips" style={{ justifyContent: 'center' }}>
                {clinic.phone && <a className="x-btn" href={`tel:${clinic.phone.replace(/[^\d+]/g, '')}`}>Call {clinic.phone}</a>}
                <Link href={`/clinic/${clinic.slug}`} prefetch={false} className="x-btn ghost">Opening hours</Link>
              </p>
            </div>
          )}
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
