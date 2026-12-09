import type { GetStaticPaths, GetStaticProps } from 'next';
import { CityView, type CityProps } from '@/dir/CityView';
import { cityProps } from '@/dir/cityProps';
import { DAY } from '@/dir/server';

export default function Page(props: CityProps) {
  return <CityView {...props} />;
}

// Built on first visit, then cached for a day.
export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' });

export const getStaticProps: GetStaticProps<CityProps> = async ({ params }) => {
  const props = await cityProps(String(params?.stateSlug), String(params?.citySlug), 1);
  return props ? { props, revalidate: DAY } : { notFound: true, revalidate: DAY };
};
