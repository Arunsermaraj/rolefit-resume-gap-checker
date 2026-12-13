import { LiveLoadingScreen } from '@/components/LiveLoadingScreen';

export default function Loading() {
  return <LiveLoadingScreen visible={true} mode="boot" />;
}