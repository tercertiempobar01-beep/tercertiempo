import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";


// ============================================================
// FUENTES
// ============================================================

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});


const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});


// ============================================================
// CONFIGURACIÓN DEL LOGO
// ============================================================

// Este logo se utiliza para Open Graph y redes sociales.
// El favicon se carga automáticamente desde:
//
// app/icon.png
//
const LOGO_IMAGE_URL =
  "/logo-tercer-tiempo-fondo-negro.png";


// ============================================================
// URL DEL SITIO
// ============================================================

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://tercer-tiempo-bar.vercel.app";


// ============================================================
// DESCRIPCIÓN
// ============================================================

const DESCRIPCION =
  "Tercer Tiempo: sistema de gestión y ventas para bares y negocios de bebidas. Controla mesas, pedidos y ventas en un solo lugar.";


// ============================================================
// METADATA
// ============================================================

export const metadata: Metadata = {

  metadataBase: new URL(SITE_URL),


  title: {

    default:
      "Tercer Tiempo | Sistema de gestión y ventas",

    template:
      "%s · Tercer Tiempo",

  },


  description:
    DESCRIPCION,


  applicationName:
    "Tercer Tiempo",


  keywords: [

    "Tercer Tiempo",

    "sistema de ventas",

    "gestión de mesas",

    "bar",

    "cervecería",

    "bebidas",

    "punto de venta",

    "POS",

  ],


  authors: [

    {
      name:
        "Tercer Tiempo",
    },

  ],


  // ==========================================================
  // FAVICON
  // ==========================================================
  //
  // Next.js detecta automáticamente:
  //
  // app/icon.png
  //
  // No es necesario declarar "icons" aquí.
  // ==========================================================


  openGraph: {

    type:
      "website",


    locale:
      "es_CO",


    siteName:
      "Tercer Tiempo",


    title:
      "Tercer Tiempo | Sistema de gestión y ventas",


    description:
      DESCRIPCION,


    images: [

      {

        url:
          LOGO_IMAGE_URL,


        width:
          512,


        height:
          512,


        alt:
          "Tercer Tiempo",

      },

    ],

  },


  twitter: {

    card:
      "summary",


    title:
      "Tercer Tiempo | Sistema de gestión y ventas",


    description:
      DESCRIPCION,


    images: [

      LOGO_IMAGE_URL,

    ],

  },


  robots: {

    index:
      false,


    follow:
      false,

  },

};


// ============================================================
// VIEWPORT
// ============================================================

export const viewport: Viewport = {

  themeColor:
    "#0b0a08",


  colorScheme:
    "dark",


  width:
    "device-width",


  initialScale:
    1,

};


// ============================================================
// ROOT LAYOUT
// ============================================================

type RootLayoutProps = {

  children:
    ReactNode;

};


export default function RootLayout({

  children,

}: RootLayoutProps) {

  return (

    <html
      lang="es"
      className={`
        ${geistSans.variable}
        ${geistMono.variable}
        h-full
        antialiased
      `}
    >

      <body className="min-h-full">

        {children}

      </body>

    </html>

  );

}