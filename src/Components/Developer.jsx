import React from 'react';
import { Mail, Globe, MapPin, Code, Cpu, ExternalLink, Facebook, Linkedin, Phone } from 'lucide-react';

export default function Developer() {
  return (
    <div className="max-w-3xl mx-auto py-12 px-4 animate-fade-in pb-32">
      <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] p-8 md:p-12 shadow-2xl border border-gray-100 dark:border-gray-800 relative overflow-hidden">
        {/* Decorative background */}
        <div className="absolute top-0 left-0 w-full h-40 bg-gradient-to-br from-emerald-500/20 via-cyan-500/20 to-transparent blur-3xl -z-10" />
        <div className="absolute bottom-0 right-0 w-64 h-64 bg-emerald-500/10 blur-3xl rounded-full -z-10" />

        <div className="flex flex-col md:flex-row gap-8 items-center md:items-start mb-12 relative z-10">
          <div className="w-48 h-48  shrink-0 rounded-[2rem] bg-gradient-to-br from-emerald-500 to-cyan-400 p-1 shadow-xl transition-transform duration-500">
            <div className="w-full h-full bg-white dark:bg-gray-900 rounded-[1.8rem] flex items-center justify-center overflow-hidden">
              <img src="/dp-new.jpg" alt="Omar Faruk" className="w-full h-full object-cover" />
            </div>
          </div>

          <div className="text-center md:text-left">
            <h1 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tight mb-3">Omar Faruk</h1>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mb-2">Web Developer & Computer Enthusiast</p>
            <p className="text-gray-500 dark:text-gray-400 font-medium max-w-lg mb-4">
              CSE undergraduate student (Final year). Passionate about building premium, highly-performant digital experiences. Available to build new projects for clients.
            </p>
            <div className="flex flex-wrap gap-3 justify-center md:justify-start">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300">
                <MapPin size={14} className="text-emerald-500" /> Sylhet, BD
              </div>
              <a href="mailto:omar@devcsl.tech" className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 hover:text-emerald-600 transition-colors">
                <Mail size={14} className="text-emerald-500" /> omar@devcsl.tech
              </a>
              <a href="https://devcsl.tech" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 hover:text-emerald-600 transition-colors">
                <Globe size={14} className="text-emerald-500" /> devcsl.tech
              </a>
              <a href="https://wa.me/8801839467728" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 hover:text-emerald-600 transition-colors">
                <Phone size={14} className="text-emerald-500" /> +8801839467728
              </a>
              <a href="https://www.facebook.com/cslomarfaruk1/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 hover:text-blue-600 transition-colors">
                <Facebook size={14} className="text-blue-500" /> Facebook
              </a>
              <a href="https://www.linkedin.com/in/csl-omarfaruk/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-sky-50 dark:hover:bg-sky-500/10 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 hover:text-sky-600 transition-colors">
                <Linkedin size={14} className="text-sky-500" /> LinkedIn
              </a>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 relative z-10">
          <div className="bg-gray-50 dark:bg-gray-800/50 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 hover:shadow-lg transition-shadow">
            <div className="w-12 h-12 bg-emerald-500/10 text-emerald-600 rounded-2xl flex items-center justify-center mb-4">
              <Code size={24} />
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white mb-2">Recent Project</h3>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-4">
              A comprehensive university admission portal handling complex data, real-time sync, and security.
            </p>
            <a href="https://admission.sec.ac.bd" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-emerald-600 font-bold text-sm hover:underline">
              admission.sec.ac.bd (Live) <ExternalLink size={14} />
            </a>
          </div>

          <div className="bg-gray-50 dark:bg-gray-800/50 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 hover:shadow-lg transition-shadow">
            <div className="w-12 h-12 bg-cyan-500/10 text-cyan-600 rounded-2xl flex items-center justify-center mb-4">
              <Cpu size={24} />
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white mb-2">My Services</h3>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-4">
              Specialized in modern MERN Stack architectures, full-stack solutions, UI/UX design, and scalable web apps.
            </p>
            <a href="https://devcsl.tech" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-cyan-600 font-bold text-sm hover:underline">
              View my portfolio <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
