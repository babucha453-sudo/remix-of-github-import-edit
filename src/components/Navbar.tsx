import { SiteHeader } from '@/dir/chrome';

// Older pages use the same header as the directory pages.
export function Navbar() {
  return (
    <div className="x-legacy-top">
      <SiteHeader />
    </div>
  );
}
