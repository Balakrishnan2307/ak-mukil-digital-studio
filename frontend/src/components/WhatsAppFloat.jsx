import React from 'react';
import { motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildWhatsAppUrl } from '../lib/api';

export default function WhatsAppFloat() {
  const { settings } = useApp();
  return (
    <motion.a
      href={buildWhatsAppUrl(settings.whatsapp)}
      target="_blank"
      rel="noreferrer"
      className="wa-float"
      whileHover={{ scale: 1.06, y: -3 }}
      whileTap={{ scale: 0.96 }}
      aria-label="WhatsApp Enquiry"
    >
      <MessageCircle size={20} />
      <span>WhatsApp</span>
    </motion.a>
  );
}
