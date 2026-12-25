export default function PdfExportButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} download className="btn btn-secondary text-sm">
      {children}
    </a>
  );
}
