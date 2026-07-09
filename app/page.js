"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Shield, User, Building2 } from "lucide-react";

export default function Home() {
  const images = [
    {
      src: "/images/slide1.png",
      alt: "Modern Construction Site",
      title: "Building the Future",
      description: "Developing world-class infrastructure with precision and quality.",
    },
    {
      src: "/images/slide2.png",
      alt: "Construction Workers and Engineers",
      title: "Expert Engineering",
      description: "Our dedicated professionals bring blueprints to life safely.",
    },
    {
      src: "/images/slide3.png",
      alt: "Architect Blueprint Drawing",
      title: "Innovative Architecture",
      description: "Meticulous design planning for optimal space and modern aesthetics.",
    },
  ];

  const [currentIndex, setCurrentIndex] = useState(0);

  // Auto-slide every 4 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [images.length]);

  const prevSlide = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + images.length) % images.length);
  };

  const nextSlide = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800">
      
      {/* Navbar / Top Branding */}
      <header className="bg-white border-b border-slate-100 py-4 px-6 shadow-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-light rounded-lg text-primary-dark">
              <Building2 className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <span className="font-extrabold text-xl tracking-tight text-slate-900">
                HASHI<span className="text-primary font-black">HIVE</span>
              </span>
            </div>
          </div>
          <div className="flex gap-4">
            <Link 
              href="/login?role=client" 
              className="text-sm font-semibold text-slate-600 hover:text-primary-dark transition-all px-3 py-2 rounded-md hover:bg-slate-50"
            >
              Client Login
            </Link>
            <Link 
              href="/login?role=admin" 
              className="text-sm font-semibold text-slate-600 hover:text-primary-dark transition-all px-3 py-2 rounded-md hover:bg-slate-50"
            >
              Admin Portal
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex flex-col items-center">
        
        {/* 1. Top Section - Welcome Message */}
        <section className="text-center py-10 px-4 max-w-4xl w-full">
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-3">
            WELCOME TO hashihive
          </h1>
          <p className="text-lg md:text-xl font-medium text-primary-dark uppercase tracking-widest">
            Construction Management System
          </p>
        </section>

        {/* 2. Image Slider */}
        <section className="w-full max-w-6xl px-4 md:px-6 mb-12">
          <div className="relative w-full h-[300px] md:h-[450px] overflow-hidden rounded-2xl shadow-xl group bg-slate-900">
            {/* Images */}
            {images.map((img, idx) => (
              <div
                key={idx}
                className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out ${
                  idx === currentIndex ? "opacity-100 z-10" : "opacity-0 z-0"
                }`}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent z-20" />
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  priority={idx === 0}
                  className="object-cover object-center"
                />
                {/* Content Overlay */}
                <div className="absolute bottom-6 left-6 right-6 md:bottom-12 md:left-12 md:right-12 z-30 text-white max-w-xl">
                  <span className="inline-block px-3 py-1 bg-primary text-slate-950 text-xs font-bold uppercase tracking-wider rounded-full mb-3 shadow-md">
                    Projects
                  </span>
                  <h2 className="text-2xl md:text-4xl font-extrabold mb-2 tracking-tight">
                    {img.title}
                  </h2>
                  <p className="text-sm md:text-base text-slate-200 font-medium">
                    {img.description}
                  </p>
                </div>
              </div>
            ))}

            {/* Navigation Arrows */}
            <button
              onClick={prevSlide}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-40 bg-white/25 hover:bg-white/40 text-white hover:text-slate-100 p-2 md:p-3 rounded-full backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 shadow-lg cursor-pointer"
              aria-label="Previous image"
            >
              <ArrowLeft className="w-5 h-5 md:w-6 md:h-6" />
            </button>
            <button
              onClick={nextSlide}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-40 bg-white/25 hover:bg-white/40 text-white hover:text-slate-100 p-2 md:p-3 rounded-full backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 shadow-lg cursor-pointer"
              aria-label="Next image"
            >
              <ArrowRight className="w-5 h-5 md:w-6 md:h-6" />
            </button>

            {/* Dots Indicator */}
            <div className="absolute bottom-4 right-1/2 translate-x-1/2 z-40 flex gap-2">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-3 h-3 rounded-full transition-all cursor-pointer ${
                    idx === currentIndex
                      ? "bg-primary scale-125"
                      : "bg-white/50 hover:bg-white/80"
                  }`}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* 3. Login Section */}
        <section className="w-full max-w-5xl px-4 mb-16">
          <div className="grid md:grid-cols-2 gap-8">
            
            {/* Left Card: Admin */}
            <div className="bg-white p-8 rounded-2xl shadow-md border border-slate-100 flex flex-col justify-between hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div>
                <div className="p-3 bg-red-50 text-red-500 rounded-xl w-fit mb-5">
                  <Shield className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-2">Login as Admin</h3>
                <p className="text-slate-500 text-sm mb-6 leading-relaxed">
                  Access the administrative control center to manage projects, create sub-admins, register staff, and view system statistics.
                </p>
              </div>
              <Link 
                href="/login?role=admin"
                className="w-full text-center py-3.5 px-6 rounded-xl font-bold text-slate-950 bg-primary hover:bg-primary-dark transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
              >
                <span>Enter Admin Panel</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Right Card: Client */}
            <div className="bg-white p-8 rounded-2xl shadow-md border border-slate-100 flex flex-col justify-between hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div>
                <div className="p-3 bg-primary-light text-primary-dark rounded-xl w-fit mb-5">
                  <User className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-2">Login as Client</h3>
                <p className="text-slate-500 text-sm mb-6 leading-relaxed">
                  Enter the client area to track project status, review blueprints, contact managers, and check billing history.
                </p>
              </div>
              <Link 
                href="/login?role=client"
                className="w-full text-center py-3.5 px-6 rounded-xl font-bold text-slate-950 bg-primary hover:bg-primary-dark transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
              >
                <span>Enter Client Area</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

          </div>
        </section>

      </main>

      {/* 4. Footer */}
      <footer className="bg-slate-900 text-slate-400 py-8 px-6 border-t border-slate-800">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center">
          <div className="flex items-center gap-2">
            <div className="p-1 bg-white/10 rounded text-primary">
              <Building2 className="w-4 h-4" />
            </div>
            <span className="font-bold text-white text-sm">hashihive CMS</span>
          </div>
          <p className="text-xs">
            &copy; {new Date().getFullYear()} hashihive. All rights reserved.
          </p>
        </div>
      </footer>

    </div>
  );
}
