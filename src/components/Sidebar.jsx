// Sidebar.jsx — Vertical icon navigation bar on the left side
// Shows icons for each section, highlights the active one

import React from 'react';
import { Leaf, ShieldCheck, History, UserCircle } from 'lucide-react';

// Each nav item: which icon to show, label on hover, and which section index it maps to
const navItems = [
  { icon: Leaf,        label: 'EnviroSense',  index: 0 },
  { icon: ShieldCheck, label: 'CropSense', index: 1 },
  { icon: History,     label: 'History',      index: 2 },
  { icon: UserCircle,  label: 'Profile',      index: 3 },
];

function Sidebar({ activeSection, setActiveSection }) {
  return (
    <aside className="w-16 bg-gray-900 border-r border-gray-800 flex flex-col items-center py-6 gap-6">
      
      {/* App logo / brand mark at the top */}
      <div className="w-9 h-9 rounded-xl bg-green-500 flex items-center justify-center mb-4">
        <Leaf size={20} className="text-white" />
      </div>

      {/* Navigation icons */}
      {navItems.map(({ icon: Icon, label, index }) => (
        <button
          key={index}
          onClick={() => setActiveSection(index)}
          title={label}  // shows label on hover as tooltip
          className={`
            w-10 h-10 rounded-xl flex items-center justify-center
            transition-all duration-200 group relative
            ${activeSection === index
              ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
              : 'text-gray-500 hover:text-white hover:bg-gray-800'
            }
          `}
        >
          <Icon size={20} />

          {/* Tooltip that appears on hover */}
          <span className="
            absolute left-14 bg-gray-800 text-white text-xs px-2 py-1 rounded-md
            opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap
            pointer-events-none z-50
          ">
            {label}
          </span>
        </button>
      ))}

    </aside>
  );
}

export default Sidebar;
