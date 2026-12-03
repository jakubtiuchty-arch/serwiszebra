'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Menu, X, User, LogIn, BookOpen, Download, HelpCircle, Info, Phone, Home, Video, ShoppingBag, Barcode } from 'lucide-react'
import { trackCTAClick, trackInternalLink } from '@/lib/analytics'

interface HeaderProps {
  currentPage?: 'home' | 'blog' | 'panel' | 'other'
  hidePartnerLogos?: boolean
}

export default function Header({ currentPage = 'other', hidePartnerLogos = false }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="bg-white border-b border-gray-200 shadow-sm">
      {/* TOP BAR - UKRYTE NA MOBILE */}
      <div className="hidden md:block py-1.5 px-3 sm:px-4 bg-gray-50 border-b border-gray-200 shadow-[inset_0_2px_4px_0_rgba(0,0,0,0.06)]">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center gap-x-3 lg:gap-x-5 text-xs text-gray-600">
            <span className="whitespace-nowrap">
              Od <strong className="font-semibold text-[#1e3a5f]">25 lat</strong> na rynku
            </span>
            <span aria-hidden className="text-gray-300">·</span>
            <span className="whitespace-nowrap">
              <strong className="font-semibold text-[#1e3a5f]">Tysiące</strong> skutecznych napraw
            </span>
            <span aria-hidden className="text-gray-300">·</span>
            <span className="whitespace-nowrap">
              <strong className="font-semibold text-[#1e3a5f]">Maksymalnie skrócony</strong> proces napraw
            </span>
          </div>
        </div>
      </div>

      {/* NAVBAR */}
      <nav className="pr-3 md:pr-0 pl-3 sm:pl-4">
        <div className="max-w-[1400px] mx-auto">
          <div className="flex items-center h-14 sm:h-16">
            {/* Bez prefetchu: chunk strony głównej (26 KiB) dociągał się na każdej karcie produktu */}
            <Link href="/" prefetch={false} className="flex items-center gap-1 sm:gap-3 -ml-2 sm:-ml-3 md:-ml-6">
              {/* TAKMA Logo */}
              <div className="w-[110px] sm:w-[160px] md:w-[180px] h-[46px] sm:h-[62px] md:h-[68px] relative">
                <Image
                  src="/takma_logo_1.png"
                  sizes="180px"
                  alt="TAKMA Logo"
                  fill
                  className="object-contain"
                />
              </div>

              {!hidePartnerLogos && (
                <>
                  {/* Premier Partner Logo - mniejsze na mobile */}
                  <div className="w-12 sm:w-16 md:w-20 h-8 sm:h-11 md:h-[53px] relative">
                    <Image
                      src="/premier-partner-1.png"
                  sizes="80px"
                      alt="Premier Partner"
                      fill
                      className="object-contain transition-transform duration-300 md:hover:scale-[2.5] relative md:hover:z-50"
                    />
                  </div>

                  {/* Repair Specialist Logo - mniejsze na mobile */}
                  <div className="w-[52px] sm:w-[70px] md:w-[84px] h-8 sm:h-11 md:h-[53px] relative">
                    <Image
                      src="/repair_specialist.png"
                  sizes="84px"
                      alt="Repair Specialist"
                      fill
                      className="object-contain transition-transform duration-300 md:hover:scale-[2.5] relative md:hover:z-50"
                    />
                  </div>
                </>
              )}
            </Link>

            <div className="ml-auto flex items-center gap-1.5 sm:gap-3 md:gap-4 mr-0">
              {/* Hamburger do xl, nie do md: dwanaście linków nawigacji ma łącznie
                  821 px, a razem z logo (368 px) nie mieszczą się w wierszu poniżej
                  1280 px — poprzednio wychodziły poza ekran i robiły poziomy pasek
                  przewijania na KAŻDEJ stronie serwisu */}
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="xl:hidden p-2 bg-white rounded-lg border border-gray-200 shadow-sm hover:bg-gray-50 transition-colors"
                aria-label="Otwórz menu"
              >
                <Menu className="w-5 h-5 text-gray-700" />
              </button>

              {/* DESKTOP - wszystkie linki */}
              <Link href="/#co-naprawiamy" className="hidden xl:block text-sm text-gray-700 hover:text-gray-900 transition-colors">
                Co naprawiamy
              </Link>
              <Link href="/#cennik" className="hidden xl:block text-sm text-gray-700 hover:text-gray-900 transition-colors">
                Cennik
              </Link>
              <Link href="/jak-to-dziala" className="hidden xl:block text-sm text-gray-700 hover:text-gray-900 transition-colors">
                Jak to działa
              </Link>
              
              <Link href="/blog" className="hidden xl:block text-sm text-gray-700 hover:text-gray-900 transition-colors">
                Blog
              </Link>
              
              <Link href="/instrukcje" className="hidden xl:block text-sm text-gray-700 hover:text-gray-900 transition-colors">
                Instrukcje
              </Link>
              
              <Link href="/poradniki-wideo" className="hidden xl:block text-sm text-gray-700 hover:text-gray-900 transition-colors">
                Poradniki wideo
              </Link>
              
              <Link href="/o-nas" className="hidden xl:block text-sm text-gray-700 hover:text-gray-900 transition-colors">
                O nas
              </Link>
              
              <Link href="/kontakt" className="hidden xl:block text-sm text-gray-700 hover:text-gray-900 transition-colors">
                Kontakt
              </Link>

              <Link href="/#formularz" className="hidden xl:block text-sm text-gray-700 hover:text-gray-900 transition-colors">
                Formularz
              </Link>
              <Link href="/panel" className="hidden xl:block text-sm text-gray-700 hover:text-gray-900 transition-colors">
                Panel serwisowy
              </Link>
              
              {/* Sklep */}
              <Link 
                href="/sklep" 
                className="hidden xl:block px-3 py-1.5 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 rounded-full border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all"
              >
                <span className="text-sm font-semibold text-gray-900">Sklep</span>
              </Link>

              <Link href="/logowanie" className="hidden xl:block text-sm text-gray-700 hover:text-gray-900 transition-colors font-medium">
                Zaloguj
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* MOBILE MENU - slide from right */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 xl:hidden">
          {/* Overlay */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          
          {/* Menu panel */}
          <div className="absolute right-0 top-0 bottom-0 w-72 bg-white shadow-2xl animate-slide-in-right">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <span className="font-semibold text-gray-900">Menu</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 -mr-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Zamknij menu"
              >
                <X className="w-5 h-5 text-gray-700" />
              </button>
            </div>

            {/* Links */}
            <nav className="p-3 space-y-0.5">
              <Link
                href="/panel"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
              >
                <User className="w-4 h-4" />
                <span className="font-medium">Panel klienta</span>
              </Link>
              
              <Link
                href="/logowanie"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span className="font-medium">Logowanie</span>
              </Link>

              <div className="my-2 border-t border-gray-200" />

              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Strona główna</span>
              </Link>
              
              <Link
                href="/blog"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>Blog</span>
              </Link>
              
              <Link
                href="/instrukcje"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Instrukcje</span>
              </Link>
              
              <Link
                href="/poradniki-wideo"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <Video className="w-4 h-4" />
                <span>Poradniki wideo</span>
              </Link>
              
              <Link
                href="/sterowniki"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Sterowniki</span>
              </Link>

              <Link
                href="/podglad-zpl"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <Barcode className="w-4 h-4" />
                <span>Podgląd ZPL</span>
              </Link>
              
              <Link
                href="/sklep"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="font-medium">Sklep</span>
              </Link>
              
              <Link
                href="/faq"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <HelpCircle className="w-4 h-4" />
                <span>FAQ</span>
              </Link>
              
              <Link
                href="/o-nas"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <Info className="w-4 h-4" />
                <span>O nas</span>
              </Link>
              
              <Link
                href="/kontakt"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>Kontakt</span>
              </Link>
            </nav>

            {/* Bottom CTA */}
            <div className="absolute bottom-0 left-0 right-0 p-3 border-t border-gray-200 bg-gray-50">
              <Link
                href="/#formularz"
                onClick={() => {
                  trackCTAClick('Zgłoś naprawę', 'header_mobile_menu')
                  setMobileMenuOpen(false)
                }}
                className="block w-full py-2.5 px-4 bg-blue-600 text-white text-sm text-center font-semibold rounded-lg hover:bg-blue-700 transition-colors"
              >
                Zgłoś naprawę
              </Link>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes slide-in-right {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}
