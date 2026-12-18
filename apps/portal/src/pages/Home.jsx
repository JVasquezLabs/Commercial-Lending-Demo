
import React from 'react';
import { Button } from '@commercial-lending-demo/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@commercial-lending-demo/ui/components/card';
import { Zap, Target, ShieldCheck, ArrowRight, Clock, CalendarDays, CheckCircle, Star, FileText, Search, CheckSquare, Phone, Mail, MapPin } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { Link } from 'react-router-dom';

const FeatureCard = ({ icon, title, children }) => (
  <Card className="bg-white shadow-lg hover:shadow-xl transition-shadow duration-300 border-slate-100 rounded-2xl h-full">
    <CardHeader className="flex flex-col items-start gap-4">
      <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center">
        {icon}
      </div>
      <CardTitle className="text-xl font-semibold text-slate-900">{title}</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-slate-600">{children}</p>
    </CardContent>
  </Card>
);

const HowItWorksStep = ({ number, icon, title, duration, isLast, children }) => (
    <div className="relative flex-1">
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-100 h-full text-left">
            <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    {icon}
                </div>
                <span className="text-4xl font-bold text-slate-200">{number}</span>
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">{title}</h3>
            <p className="text-slate-500 text-sm mb-4">{children}</p>
            <div className="flex items-center gap-2 text-xs text-slate-400">
                <Clock className="w-4 h-4" />
                <span>{duration}</span>
            </div>
        </div>
        {!isLast && (
            <div className="absolute top-1/2 left-full -translate-y-1/2 w-16 h-1 hidden lg:block">
                 <svg width="100%" height="100%" viewBox="0 0 100 2">
                    <line x1="0" y1="1" x2="100" y2="1" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 4"/>
                </svg>
            </div>
        )}
    </div>
);

const StarRating = ({ rating }) => (
    <div className="flex gap-1">
        {[...Array(5)].map((_, i) => (
            <Star key={i} className={`w-5 h-5 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-slate-300'}`} />
        ))}
    </div>
);

const TestimonialCard = ({ rating, quote, avatar, name, title, loanAmount, fundedIn }) => (
    <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-100 flex flex-col justify-between h-full">
        <div>
            <StarRating rating={rating} />
            <p className="text-slate-700 mt-4 italic">"{quote}"</p>
        </div>
        <div className="mt-6 pt-6 border-t border-slate-200">
            <div className="flex items-center gap-4 mb-4">
                <img src={avatar} alt={name} className="w-12 h-12 rounded-full object-cover" />
                <div>
                    <p className="font-semibold text-slate-900">{name}</p>
                    <p className="text-sm text-slate-500">{title}</p>
                </div>
            </div>
            <div className="flex justify-between text-sm">
                <div className="text-slate-500">Loan Amount: <span className="font-medium text-slate-700">{loanAmount}</span></div>
                <div className="text-slate-500">Funded in: <span className="font-medium text-slate-700">{fundedIn}</span></div>
            </div>
        </div>
    </div>
);

export default function HomePage() {
  const logoUrl = "/logo.svg";
  
  const testimonials = [
      {
          rating: 5,
          quote: "Commercial Lending Demo made getting a business loan incredibly simple. The qualification process took just minutes, and I was matched with three excellent loan options. The transparency in fees and terms was refreshing compared to traditional lenders.",
          avatar: "https://randomuser.me/api/portraits/women/68.jpg",
          name: "Sarah Mitchell",
          title: "CEO, Mitchell Marketing",
          loanAmount: "$75,000",
          fundedIn: "2 days"
      },
      {
          rating: 5,
          quote: "I needed equipment financing quickly for a big project. Commercial Lending Demo's team understood my business needs and connected me with a lender that offered competitive rates. The whole process was professional and efficient.",
          avatar: "https://randomuser.me/api/portraits/men/75.jpg",
          name: "Marcus Rodriguez",
          title: "Owner, Rodriguez Construction",
          loanAmount: "$150,000",
          fundedIn: "3 days"
      },
      {
          rating: 5,
          quote: "As a small business owner, I was worried about hidden fees. Commercial Lending Demo provided a clear breakdown of all costs upfront. Their platform is user-friendly, and their customer service is top-notch. Highly recommend!",
          avatar: "https://randomuser.me/api/portraits/women/44.jpg",
          name: "Emily Chen",
          title: "Founder, Chen's Baked Goods",
          loanAmount: "$25,000",
          fundedIn: "24 hours"
      }
  ];

  const stats = [
      { value: "4.9/5", label: "Customer Rating", icon: <Star className="w-6 h-6 text-blue-500"/> },
      { value: "$500M+", label: "Funded to Businesses", icon: <Zap className="w-6 h-6 text-blue-500"/> },
      { value: "98%", label: "Approval Rate", icon: <CheckCircle className="w-6 h-6 text-blue-500"/> },
      { value: "24-Hour", label: "Funding Available", icon: <Clock className="w-6 h-6 text-blue-500"/> },
  ];

  return (
    <div className="bg-gradient-to-br from-blue-50 via-white to-slate-50 text-slate-800">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-6 py-24 md:py-32">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
                {/* Left side - Content */}
                <div className="text-left">
                    <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-slate-900 leading-tight mb-6">
                        Fair-Cost Loans for Your Growing <span className="text-blue-600">Business</span>
                    </h1>
                    <p className="text-lg md:text-xl text-slate-600 mb-8 max-w-xl">
                        Get matched with the perfect loan program for your business needs. No hidden fees, transparent terms, and quick qualification process.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4">
                        <Link to={createPageUrl('LoanApplication')}>
                            <Button size="lg" className="bg-[#3366CC] hover:bg-blue-700 text-[#F6F8FB] h-14 px-8 text-lg font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all">
                                Get Started Now
                                <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                        </Link>
                        <Button variant="outline" size="lg" className="h-14 px-8 text-lg font-semibold rounded-lg border-slate-300 hover:bg-slate-50">
                            Learn More
                        </Button>
                    </div>
                    <p className="mt-4 text-sm text-slate-500">No FICO score impact. No obligation.</p>
                </div>
                
                {/* Right side - Image/Video container */}
                <div className="relative">
                    <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                        {/* Image - can be easily replaced with video later */}
                        <img 
                            src="https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=2940&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D" 
                            alt="Business team meeting discussing growth and funding"
                            className="w-full h-auto object-cover"
                        />
                        
                        {/* Video placeholder - uncomment and customize when ready */}
                        {/* 
                        <video 
                            autoPlay 
                            muted 
                            loop 
                            playsInline
                            className="w-full h-auto object-cover"
                        >
                            <source src="YOUR_VIDEO_URL.mp4" type="video/mp4" />
                            Your browser does not support the video tag.
                        </video>
                        */}
                    </div>
                    
                    {/* Decorative elements */}
                    <div className="absolute -top-4 -right-4 w-24 h-24 bg-blue-100 rounded-full opacity-20"></div>
                    <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-blue-200 rounded-full opacity-20"></div>
                </div>
            </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-bold text-slate-900">Why Choose Commercial Lending Demo for Your Business Funding?</h2>
                <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">We simplify the lending process, so you can focus on what matters most—running your business.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
                <FeatureCard icon={<Zap className="w-7 h-7 text-blue-600" />} title="Speedy Pre-qualification">
                    Find out how much you qualify for in just a few minutes. Our streamlined application process is quick, easy, and secure.
                </FeatureCard>
                <FeatureCard icon={<Target className="w-7 h-7 text-blue-600" />} title="One Application, Many Offers">
                    Apply once to get access to our network of over 75 trusted lenders. We do the heavy lifting to find you the best rates and terms.
                </FeatureCard>
                <FeatureCard icon={<ShieldCheck className="w-7 h-7 text-blue-600" />} title="Safe, Secure, and Transparent">
                    Your data security is our top priority. We offer full transparency with no hidden fees, so you can make informed decisions with confidence.
                </FeatureCard>
            </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20">
          <div className="max-w-7xl mx-auto px-6 text-center">
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Get Funded in 3 Easy Steps</h2>
              <p className="text-lg text-slate-600 mb-16">From application to funding in as little as 24 hours.</p>
              <div className="flex flex-col lg:flex-row gap-8 lg:gap-16">
                  <HowItWorksStep number="01" icon={<FileText className="w-6 h-6 text-blue-600"/>} title="Submit Your Application" duration="Takes 2-3 minutes">
                      Fill out our simple online form with some basic information about your business. It's fast, free, and won't affect your credit score.
                  </HowItWorksStep>
                  <HowItWorksStep number="02" icon={<Search className="w-6 h-6 text-blue-600"/>} title="Review Your Offers" duration="Within hours">
                      We'll match you with the best loan options from our network. Compare your pre-qualified offers and choose the one that works for you.
                  </HowItWorksStep>
                  <HowItWorksStep number="03" icon={<CheckSquare className="w-6 h-6 text-blue-600"/>} title="Get Funded" duration="As fast as 24 hours" isLast>
                      Once you've selected your offer, complete the final steps with your chosen lender. Funds are often deposited directly into your account.
                  </HowItWorksStep>
              </div>
          </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-6">
              <div className="text-center mb-16">
                  <h2 className="text-3xl md:text-4xl font-bold text-slate-900">Trusted by Businesses Like Yours</h2>
                  <p className="mt-4 text-lg text-slate-600">See what our clients have to say about their experience with Commercial Lending Demo.</p>
              </div>
              <div className="grid lg:grid-cols-3 gap-8">
                  {testimonials.map((testimonial, index) => (
                      <TestimonialCard key={index} {...testimonial} />
                  ))}
              </div>
          </div>
      </section>

      {/* Stats Section */}
      <section className="bg-blue-600 text-white">
          <div className="max-w-7xl mx-auto px-6 py-16">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                  {stats.map((stat, index) => (
                      <div key={index} className="flex flex-col items-center">
                          <div className="mb-2">{stat.icon}</div>
                          <div className="text-3xl md:text-4xl font-bold">{stat.value}</div>
                          <div className="text-sm md:text-base text-blue-200">{stat.label}</div>
                      </div>
                  ))}
              </div>
          </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 text-center">
          <div className="max-w-4xl mx-auto px-6">
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900">Ready to Grow Your Business?</h2>
              <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">
                  Unlock your business's potential today. Get the funding you need with the speed and simplicity you deserve.
              </p>
              <div className="mt-10">
                  <Link to={createPageUrl('LoanApplication')}>
                      <Button size="lg" className="bg-[#3366CC] hover:bg-blue-700 text-[#F6F8FB] h-14 px-10 text-lg font-semibold rounded-full shadow-lg hover:shadow-xl transition-all">
                          Get Started Now
                          <ArrowRight className="w-5 h-5 ml-2" />
                      </Button>
                  </Link>
              </div>
          </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-800 text-slate-300">
          <div className="max-w-7xl mx-auto px-6 py-12">
              <div className="grid md:grid-cols-3 gap-8">
                  <div className="space-y-4">
                      <img src={logoUrl} alt="Commercial Lending Demo logo" className="h-8 w-auto bg-white p-1 rounded"/>
                      <p className="text-sm text-slate-400">Commercial Lending Demo is a business financing marketplace that connects small businesses with a network of lenders. We are not a direct lender.</p>
                  </div>
                  <div className="space-y-4">
                      <h3 className="font-semibold text-white">Contact Us</h3>
                      <ul className="space-y-2 text-sm">
                          <li className="flex items-center gap-2"><Mail className="w-4 h-4 text-blue-400"/> demo@example.com</li>
                          <li className="flex items-center gap-2"><Phone className="w-4 h-4 text-blue-400"/> (800) 555-1234</li>
                          <li className="flex items-center gap-2"><MapPin className="w-4 h-4 text-blue-400"/> 123 Funding Lane, Suite 100, Capital City, USA</li>
                      </ul>
                  </div>
                   <div className="space-y-4">
                      <h3 className="font-semibold text-white">Legal</h3>
                      <ul className="space-y-2 text-sm">
                          <li><a href="#" className="hover:text-white">Privacy Policy</a></li>
                          <li><a href="#" className="hover:text-white">Terms of Service</a></li>
                      </ul>
                  </div>
              </div>
              <div className="mt-12 border-t border-slate-700 pt-8 text-center text-sm text-slate-400">
                  &copy; {new Date().getFullYear()} Commercial Lending Demo. All rights reserved.
              </div>
          </div>
      </footer>
    </div>
  );
}
