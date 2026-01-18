export interface Campaign {
  id: string;
  title: string;
  description: string;
  shortDescription: string;
  image: string;
  creator: string;
  creatorName: string;
  goal: number;
  raised: number;
  contributors: number;
  deadline: Date;
  status: 'active' | 'funded' | 'failed';
  category: string;
}

export const mockCampaigns: Campaign[] = [
  {
    id: '1',
    title: 'Decentralized AI Research Platform',
    shortDescription: 'Building the future of collaborative AI research on-chain',
    description: 'We are creating a decentralized platform that enables researchers worldwide to collaborate on AI models without centralized control. All contributions, datasets, and model improvements will be tracked on-chain, ensuring transparency and fair attribution.',
    image: 'https://images.unsplash.com/photo-1609619385076-36a873425636?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0ZWNobm9sb2d5JTIwaW5ub3ZhdGlvbnxlbnwxfHx8fDE3Njg2NzIyNzJ8MA&ixlib=rb-4.1.0&q=80&w=1080',
    creator: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb5',
    creatorName: 'Sarah Chen',
    goal: 50,
    raised: 38.5,
    contributors: 127,
    deadline: new Date('2026-03-15'),
    status: 'active',
    category: 'Technology',
  },
  {
    id: '2',
    title: 'Sustainable Ocean Cleanup Initiative',
    shortDescription: 'Removing plastic from oceans using blockchain-verified tracking',
    description: 'Every piece of plastic removed from the ocean will be logged on-chain. We use IoT sensors and smart contracts to verify cleanup progress in real-time. Contributors can track their environmental impact transparently.',
    image: 'https://images.unsplash.com/photo-1675116731363-c17d957f3444?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdXN0YWluYWJsZSUyMGVuZXJneXxlbnwxfHx8fDE3Njg2NDU3Mjl8MA&ixlib=rb-4.1.0&q=80&w=1080',
    creator: '0x8ba1f109551bD432803012645Ac136ddd64DBA72',
    creatorName: 'Ocean Protocol',
    goal: 100,
    raised: 94.2,
    contributors: 342,
    deadline: new Date('2026-02-28'),
    status: 'active',
    category: 'Environment',
  },
  {
    id: '3',
    title: 'Open-Source Medical Research Fund',
    shortDescription: 'Democratizing access to life-saving medical research',
    description: 'Traditional medical research is locked behind paywalls. We are funding open-source research into rare diseases, with all findings published freely on IPFS and indexed on-chain for permanent access.',
    image: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtZWRpY2FsJTIwcmVzZWFyY2h8ZW58MXx8fHwxNzY4NjYyNzE2fDA&ixlib=rb-4.1.0&q=80&w=1080',
    creator: '0x9f2Df0fed2c77648de5860a4cC508Cd0818c85b8',
    creatorName: 'Dr. Marcus Webb',
    goal: 75,
    raised: 75,
    contributors: 203,
    deadline: new Date('2026-01-20'),
    status: 'funded',
    category: 'Health',
  },
  {
    id: '4',
    title: 'Digital Art Museum in the Metaverse',
    shortDescription: 'Curating digital art accessible to everyone, everywhere',
    description: 'A community-owned virtual museum showcasing emerging digital artists. All artworks are NFTs, and the museum governance is fully decentralized through DAO voting.',
    image: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhcnQlMjBnYWxsZXJ5fGVufDF8fHx8MTc2ODY2MDg5OXww&ixlib=rb-4.1.0&q=80&w=1080',
    creator: '0x1aD91ee08f21bE3dE0BA2ba6918E714dA6B45836',
    creatorName: 'MetaGallery DAO',
    goal: 30,
    raised: 22.8,
    contributors: 89,
    deadline: new Date('2026-04-10'),
    status: 'active',
    category: 'Art',
  },
  {
    id: '5',
    title: 'Blockchain Education for Underserved Communities',
    shortDescription: 'Free Web3 education programs for students worldwide',
    description: 'Providing free blockchain development courses, mentorship, and job placement assistance to students in underserved regions. Certificates are issued as NFTs.',
    image: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxlZHVjYXRpb24lMjB0ZWNobm9sb2d5fGVufDF8fHx8MTc2ODY1ODQ0NHww&ixlib=rb-4.1.0&q=80&w=1080',
    creator: '0x5d3a536E4D6DbD6114cc1Ead35777bAB948E3643',
    creatorName: 'EduChain Foundation',
    goal: 40,
    raised: 28.5,
    contributors: 156,
    deadline: new Date('2026-03-25'),
    status: 'active',
    category: 'Education',
  },
  {
    id: '6',
    title: 'Indie Game Development Fund',
    shortDescription: 'Supporting independent game creators with blockchain rewards',
    description: 'Help indie developers bring their creative visions to life. Games will integrate play-to-earn mechanics and NFT collectibles.',
    image: 'https://images.unsplash.com/photo-1715059120691-d6b06c275d74?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjcmVhdGl2ZSUyMHN0YXJ0dXB8ZW58MXx8fHwxNzY4NzE3MTM1fDA&ixlib=rb-4.1.0&q=80&w=1080',
    creator: '0xdF3e18d64BC6A983f673Ab319CCaE4f1a57C7097',
    creatorName: 'PixelForge Studios',
    goal: 25,
    raised: 12.3,
    contributors: 67,
    deadline: new Date('2026-02-14'),
    status: 'active',
    category: 'Gaming',
  },
];

export function getCampaignById(id: string): Campaign | undefined {
  return mockCampaigns.find(c => c.id === id);
}

export function getTimeRemaining(deadline: Date): string {
  const now = new Date();
  const diff = deadline.getTime() - now.getTime();
  
  if (diff <= 0) return 'Ended';
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h`;
}
