import { FaInstagram, FaFacebookF, FaPinterestP, FaBehance, FaDribbble, FaLinkedinIn, FaXTwitter, FaYoutube, FaVimeoV, FaTiktok, FaThreads, FaGithub, FaMedium, FaTelegram, FaWhatsapp, FaFlickr } from 'react-icons/fa6'
import { Shapes, Package, Printer, BookOpen, Fingerprint, Compass, Type, Clapperboard, Palette, PenTool, Layers, Sparkles, Image, Camera, Megaphone, Brush, Layout, Box, Globe, Heart, Star, Zap, Scissors, Smartphone, Monitor, Film, Music, Coffee, Lightbulb, Rocket, Mail, Link as LinkIcon } from 'lucide-react'

export const SOCIALS = {
  instagram: ['Instagram', FaInstagram], facebook: ['Facebook', FaFacebookF], pinterest: ['Pinterest', FaPinterestP], behance: ['Behance', FaBehance],
  dribbble: ['Dribbble', FaDribbble], linkedin: ['LinkedIn', FaLinkedinIn], x: ['X / Twitter', FaXTwitter], youtube: ['YouTube', FaYoutube],
  vimeo: ['Vimeo', FaVimeoV], tiktok: ['TikTok', FaTiktok], threads: ['Threads', FaThreads], github: ['GitHub', FaGithub], medium: ['Medium', FaMedium],
  telegram: ['Telegram', FaTelegram], whatsapp: ['WhatsApp', FaWhatsapp], flickr: ['Flickr', FaFlickr], email: ['Email', Mail], website: ['Website', LinkIcon],
}
export function SocialIcon({ platform, size = 18 }) {
  const Ico = SOCIALS[platform]?.[1] || LinkIcon
  return <Ico size={size} aria-hidden="true" />
}

const L = { Shapes, Package, Printer, BookOpen, Fingerprint, Compass, Type, Clapperboard, Palette, PenTool, Layers, Sparkles, Image, Camera, Megaphone, Brush, Layout, Box, Globe, Heart, Star, Zap, Scissors, Smartphone, Monitor, Film, Music, Coffee, Lightbulb, Rocket }
export const ICON_NAMES = Object.keys(L)
export function LIcon({ name, size = 24, ...p }) {
  const Ico = L[name] || Sparkles
  return <Ico size={size} aria-hidden="true" {...p} />
}
