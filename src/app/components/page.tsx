import { Inspector } from '@/components/views';
export const metadata = { title: 'Component explorer' };
export default function Page() { return <div className="page"><h1>Under the skin</h1><p className="mt-4 mb-8 max-w-xl text-lg">Choose a body style and a component, take off the bodywork, or open the engine to see it turning.</p><Inspector components /></div>; }
