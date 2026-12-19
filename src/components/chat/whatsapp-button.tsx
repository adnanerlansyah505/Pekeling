import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface WhatsAppButtonProps {
  vendorSlug: string;
  className?: string;
  size?: 'default' | 'sm' | 'lg' | 'icon' | 'pill';
  fullWidth?: boolean;
  label?: string;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
    >
      <path d="M20.52 3.48A11.94 11.94 0 0 0 12.02 0C5.4 0 .02 5.37.02 11.98c0 2.11.55 4.17 1.6 5.99L0 24l6.18-1.62a11.95 11.95 0 0 0 5.83 1.49h.01c6.61 0 11.99-5.38 11.99-11.99 0-3.2-1.25-6.21-3.49-8.4ZM12.02 21.85h-.01a9.93 9.93 0 0 1-5.06-1.39l-.36-.22-3.67.96.98-3.58-.24-.37a9.9 9.9 0 0 1-1.52-5.27c0-5.49 4.47-9.96 9.97-9.96 2.66 0 5.16 1.04 7.04 2.92a9.9 9.9 0 0 1 2.92 7.05c0 5.49-4.47 9.96-9.96 9.96Zm5.46-7.46c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );
}

export function WhatsAppButton({
  vendorSlug,
  className,
  size = 'default',
  fullWidth = false,
  label = 'WhatsApp',
}: WhatsAppButtonProps) {
  return (
    <Button asChild variant="outline" size={size} className={cn(fullWidth && 'w-full', className)}>
      <a
        href={`/api/vendors/${encodeURIComponent(vendorSlug)}/whatsapp`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <WhatsAppIcon className="size-4" />
        {label}
      </a>
    </Button>
  );
}
