'use client';

import { useState } from 'react';
import { Menu, Phone, X } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@car-dealership/ui/components/sheet';
import { formatPhoneDisplay, telHref } from '@/lib/phone';
import { MAIN_NAV, SITE_NAME } from '@/lib/site';
import { NavLinks } from './nav-links';

interface MobileNavProps {
  hotline?: string;
}

/**
 * Menu mobile (< md) bằng Sheet của shadcn (Radix Dialog): khóa focus trong panel, Esc để đóng, trả focus về nút mở.
 * Đóng khi chọn một mục để sau khi điều hướng không còn panel che trang mới.
 */
export function MobileNav({ hotline }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="md:hidden" aria-label="Mở menu">
          <Menu className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" showCloseButton={false} className="w-[min(20rem,85vw)] gap-0 p-0">
        <SheetHeader className="flex-row items-center justify-between border-b px-4 py-3">
          <SheetTitle className="text-base">{SITE_NAME}</SheetTitle>
          <SheetDescription className="sr-only">Điều hướng chính của trang</SheetDescription>
          <SheetClose asChild>
            <Button variant="ghost" size="icon-lg" aria-label="Đóng menu">
              <X className="size-5" />
            </Button>
          </SheetClose>
        </SheetHeader>
        <nav aria-label="Điều hướng chính" className="flex-1 overflow-y-auto p-3">
          <NavLinks items={MAIN_NAV} orientation="vertical" onNavigate={() => setOpen(false)} />
        </nav>
        {hotline ? (
          <div className="border-t p-4">
            <Button asChild size="lg" className="w-full">
              <a href={telHref(hotline)}>
                <Phone />
                Gọi {formatPhoneDisplay(hotline)}
              </a>
            </Button>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
