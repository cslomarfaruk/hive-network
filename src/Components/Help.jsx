import React from 'react';
import { HelpCircle, MessageCircle, FileText, Shield, Bug } from 'lucide-react';

const Help = () => {
  const links = [
    { icon: FileText, label: "What's New", desc: "Discover the latest updates in version 0.1.5" },
    { icon: HelpCircle, label: 'Feature Guide', desc: 'Explore all the features included in Hive' },
    { icon: MessageCircle, label: 'Contact Support', desc: 'Get in touch with our team' },
    { icon: Shield, label: 'Privacy Policy', desc: 'How we protect your data' },
    { icon: Bug, label: 'Report a Bug', desc: 'Found an issue? Let us know' },
  ];

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 animate-scale-in">
      <div className="text-center mb-12">
        <div className="w-16 h-16 bg-cyan-500/10 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <HelpCircle size={32} className="text-cyan-500" />
        </div>
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">How can we help?</h1>
        <p className="text-zinc-500 dark:text-zinc-400 mt-2">Find answers or get support from the Hive community</p>
      </div>

      <div className="space-y-4">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <div key={link.label} className="card-surface p-6 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all flex items-center justify-between group">
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 bg-white dark:bg-zinc-900 rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                  <Icon size={24} className="text-zinc-400 group-hover:text-cyan-500 transition-colors" />
                </div>
                <div>
                  <h3 className="font-bold text-zinc-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                    {link.label}
                  </h3>
                  <p className="text-sm text-zinc-500">{link.desc}</p>
                </div>
              </div>
              <div className="text-zinc-300 group-hover:text-zinc-500 group-hover:translate-x-1 transition-all">
                →
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-12 p-8 card-surface bg-gradient-to-br from-cyan-500/5 to-teal-500/5 border-cyan-500/20 text-center">
        <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-2">Still need help?</h2>
        <p className="text-zinc-500 text-sm mb-6">Our support team is available 24/7 for premium members.</p>
        <button className="btn-primary px-8">Start Chat</button>
      </div>
    </div>
  );
};

export default Help;
