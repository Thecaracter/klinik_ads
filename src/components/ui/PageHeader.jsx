import React from 'react';

export default function PageHeader({ title, description }) {
  return (
    <section className="relative pt-[100px] pb-[32px] md:pt-[120px] md:pb-[48px] overflow-hidden bg-linear-to-br from-primary-dark to-primary border-b border-white/10">
      {/* Subtle Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">

      </div>

      <div className="w-full px-6 md:px-12 lg:px-20 xl:px-28 relative z-10 text-center flex flex-col items-center">
        {/* Title without the decorative accent line */}
        
        <h1 className="font-display text-3xl md:text-4xl font-bold text-white mb-3 tracking-tight">
          {title}
        </h1>
        
        {description && (
          <p className="text-[1.05rem] text-white/85 max-w-2xl mx-auto leading-relaxed">
            {description}
          </p>
        )}
      </div>
    </section>
  );
}
