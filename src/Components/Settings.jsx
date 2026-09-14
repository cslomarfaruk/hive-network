import React from 'react';
import { Settings as SettingsIcon, User, Lock, Bell, Eye, Shield, Globe, LogOut } from 'lucide-react';

const Settings = () => {
  const sections = [
    { icon: User, label: 'Account Settings', desc: 'Personal info, name, and email' },
    { icon: Shield, label: 'Privacy & Safety', desc: 'Who can see your posts and profile' },
    { icon: Lock, label: 'Security', desc: 'Password and account security' },
    { icon: Bell, label: 'Notifications', desc: 'Manage alerts and push notifications' },
    { icon: Eye, label: 'Display & Accessibility', desc: 'Dark mode and font sizes' },
    { icon: Globe, label: 'Language', desc: 'Choose your preferred language' },
  ];

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 animate-scale-in">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center border border-zinc-200 dark:border-zinc-700">
          <SettingsIcon size={24} className="text-zinc-600 dark:text-zinc-300" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Settings</h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-sm">Manage your Hive experience</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <div key={section.label} className="card-surface p-5 cursor-pointer hover:border-cyan-500/30 transition-all group">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-zinc-50 dark:bg-zinc-900 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-cyan-500/10 transition-colors">
                  <Icon size={20} className="text-zinc-400 group-hover:text-cyan-500 transition-colors" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-zinc-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                    {section.label}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-1">{section.desc}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 pt-8 border-t border-zinc-200 dark:border-zinc-800">
        <button className="flex items-center gap-3 px-6 py-3 rounded-xl bg-red-500/10 text-red-500 font-bold hover:bg-red-500 hover:text-white transition-all w-full md:w-auto">
          <LogOut size={20} />
          Deactivate Account
        </button>
      </div>
    </div>
  );
};

export default Settings;
