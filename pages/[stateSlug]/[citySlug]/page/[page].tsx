import type { GetStaticPaths, GetStaticProps } from 'next';
import { CityView, type CityProps } from '@/dir/CityView';
import { cityProps } from '@/dir/cityProps';
import { DAY } from '@/dir/server';

export default function Page(props: CityProps) {
  return <CityView {...props} />;
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps: GetStaticProps<CityProps> = async ({ params }) => {
  const stateSlug = String(params?.stateSlug);
  const citySlug = String(params?.citySlug);
  const n = String(params?.page);
  if (n === '1') return { redirect: { destination: `/${stateSlug}/${citySlug}`, permanent: true } };
  if (!/^[1-9]\d{0,3}$/.test(n)) return { notFound: true };
  const props = await cityProps(stateSlug, citySlug, Number(n));
  return props ? { props, revalidate: DAY } : { notFound: true, revalidate: DAY };
};
