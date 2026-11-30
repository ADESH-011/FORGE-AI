import React from "react";
export const AgentBadge: React.FC<{ role: string }> = ({ role }) => (
  <span className="inline-flex items-center rounded-md border border-[#FF5A4E]/35 bg-[#FF5A4E]/15 px-2 py-0.5 text-[11px] font-medium text-[#F4F1EA]">{role}</span>
);
