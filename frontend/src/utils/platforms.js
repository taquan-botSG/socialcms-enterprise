export const PLATFORMS = [
  {
    id: 'facebook',
    name: 'Facebook',
    color: '#1877F2',
    bgColor: '#E7F3FF',
    icon: '📘',
    charLimit: 63206,
  },
  {
    id: 'rednote',
    name: 'RedNote',
    color: '#FF2442',
    bgColor: '#FFF0F2',
    icon: '📕',
    charLimit: 1000,
  },
  {
    id: 'reddit',
    name: 'Reddit',
    color: '#FF4500',
    bgColor: '#FFF3F0',
    icon: '🤖',
    charLimit: 40000,
  },
  {
    id: 'twitter',
    name: 'Twitter / X',
    color: '#1DA1F2',
    bgColor: '#E8F5FD',
    icon: '🐦',
    charLimit: 280,
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    color: '#0A66C2',
    bgColor: '#E8F0FB',
    icon: '💼',
    charLimit: 3000,
  },
];

export const getPlatform = (id) => PLATFORMS.find((p) => p.id === id) || PLATFORMS[3];

export const PLATFORM_MAP = Object.fromEntries(PLATFORMS.map((p) => [p.id, p]));
