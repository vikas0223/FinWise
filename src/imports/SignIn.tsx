import imgBlur from "figma:asset/1048b2c618cbdb30c98c6fb12e67b614e26f1c16.png";
import imgBlur1 from "figma:asset/82520e5a7aa1ca23d2107d6b254ffb91e18d2bbe.png";
import imgBlur2 from "figma:asset/1ebaa82ae7a0dff5664e47a9aafe40423a6b8a61.png";
import imgWallet from "figma:asset/6703a08a8c3f1cbec1c8eab52078ad3f3862ad8d.png";

function Background() {
  return (
    <div className="absolute bg-black h-[1024px] left-0 overflow-clip top-0 w-[1440px]" data-name="Background">
      <div className="absolute h-[1024px] left-0 top-0 w-[1440px]" style={{ backgroundImage: "linear-gradient(163.482deg, rgb(15, 23, 42) 40.671%, rgb(105, 0, 253) 98.32%)" }} />
      <div className="absolute h-[38px] left-[563px] opacity-0 rounded-[5px] top-[624px] w-[382px]" data-name="get started" style={{ backgroundImage: "linear-gradient(177.624deg, rgb(15, 23, 42) 40.671%, rgb(105, 0, 253) 98.32%)" }}>
        <div className="absolute inset-0 rounded-[6px]" style={{ backgroundImage: "linear-gradient(177.624deg, rgb(15, 23, 42) 40.671%, rgb(105, 0, 253) 98.32%)" }} />
        <p className="absolute font-['Inter:Bold',sans-serif] font-bold inset-[26.32%_40.84%] leading-[normal] not-italic text-[12px] text-center text-white whitespace-nowrap">Get Started</p>
      </div>
    </div>
  );
}

function TextContainer() {
  return (
    <div className="-translate-x-1/2 -translate-y-1/2 absolute h-[41px] left-1/2 overflow-clip top-[calc(50%+59.5px)] w-[610px]" data-name="Text container">
      <div className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col font-['Inter:Regular',sans-serif] font-normal h-[40px] justify-center leading-[0] left-[338.5px] not-italic text-[20px] text-center text-white top-[20px] w-[677px]">
        <p className="leading-[140px]">Your Journey to Financial Wellness Starts Here</p>
      </div>
    </div>
  );
}

function TextContainer1() {
  return (
    <div className="-translate-x-1/2 -translate-y-1/2 absolute h-[1129px] left-[calc(50%-28.5px)] overflow-clip top-[calc(50%+52.5px)] w-[1593px]" data-name="Text container">
      <div className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col font-['Inter:Extra_Bold',sans-serif] font-extrabold h-[40px] justify-center leading-[0] left-[892px] not-italic text-[48px] text-center text-white top-[514px] w-[238px]">
        <p className="leading-[140px]">FinWise</p>
      </div>
    </div>
  );
}

function Group3() {
  return (
    <div className="-translate-x-1/2 -translate-y-1/2 absolute contents left-[calc(50%-28.5px)] top-[calc(50%+52.5px)]">
      <TextContainer1 />
    </div>
  );
}

function Component1() {
  return (
    <div className="absolute inset-[0_-1.54%_0_1.54%]" data-name="Component 2">
      <svg className="absolute block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 65 64">
        <ellipse cx="32.5" cy="32" fill="url(#paint0_linear_3_123)" id="Ellipse 1" rx="32.5" ry="32" />
        <defs>
          <linearGradient gradientUnits="userSpaceOnUse" id="paint0_linear_3_123" x1="11.4706" x2="40.2089" y1="2.66667" y2="72.6557">
            <stop offset="0.360781" stopColor="#0F172A" />
            <stop offset="1" stopColor="#6900FD" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-[20.24%_15.73%_20.24%_16.85%]" data-name="Wallet">
        <img alt="" className="absolute inset-0 max-w-none object-contain pointer-events-none size-full" src={imgWallet} />
      </div>
    </div>
  );
}

function Group2() {
  return (
    <div className="absolute contents inset-[0_-1.54%_0_1.54%]">
      <Component1 />
    </div>
  );
}

function Group() {
  return (
    <div className="absolute contents inset-[0_-1.54%_0_1.54%]">
      <Group2 />
    </div>
  );
}

function Component() {
  return (
    <div className="absolute h-[64px] left-[708px] top-[220px] w-[65px]" data-name="Component 1">
      <svg className="absolute block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 65 64">
        <ellipse cx="32.5" cy="32" fill="var(--fill-0, #2C3344)" id="Ellipse 1" rx="32.5" ry="32" />
      </svg>
      <div className="absolute inset-[20.24%_15.73%_20.24%_16.85%]" data-name="Wallet">
        <img alt="" className="absolute inset-0 max-w-none object-contain pointer-events-none size-full" src={imgWallet} />
      </div>
      <Group />
    </div>
  );
}

function Group1() {
  return (
    <div className="absolute contents left-[708px] top-[220px]">
      <Component />
    </div>
  );
}

function Frame() {
  return (
    <div className="absolute content-stretch flex inset-[48%_0_0_0] items-center px-[20px] py-[10px] rounded-[5px]">
      <div aria-hidden="true" className="absolute border border-[#e2e8f0] border-solid inset-0 pointer-events-none rounded-[5px]" />
      <p className="font-['Inter:Regular',sans-serif] font-normal h-[21px] leading-none not-italic relative shrink-0 text-[#a2a2a2] text-[16px] text-left w-[186px]">Enter your Password</p>
    </div>
  );
}

function Frame1() {
  return (
    <div className="absolute content-stretch flex inset-[48%_0_0_0] items-center px-[20px] py-[10px] rounded-[5px]">
      <div aria-hidden="true" className="absolute border border-[#e2e8f0] border-solid inset-0 pointer-events-none rounded-[5px]" />
      <p className="font-['Inter:Regular',sans-serif] font-normal h-[21px] leading-none not-italic relative shrink-0 text-[#a2a2a2] text-[16px] text-left w-[186px]">Enter your email</p>
    </div>
  );
}

export default function SignIn() {
  return (
    <div className="bg-[#e3e7f9] relative size-full" data-name="sign in">
      <Background />
      <div className="-translate-x-1/2 absolute blur-[48px] h-[119px] left-[calc(50%+26.5px)] rounded-[500px] top-[459px] w-[397px]" data-name="blur">
        <img alt="" className="absolute inset-0 max-w-none object-cover opacity-64 pointer-events-none rounded-[500px] size-full" src={imgBlur} />
      </div>
      <TextContainer />
      <div className="absolute flex h-[486.93px] items-center justify-center left-[-157px] top-[-117px] w-[682.388px]" style={{ "--transform-inner-width": "1200", "--transform-inner-height": "22" } as React.CSSProperties}>
        <div className="-rotate-30 flex-none">
          <div className="blur-[100px] h-[161px] relative rounded-[37.101px] w-[695px]" data-name="blur">
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none rounded-[37.101px]">
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur} />
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur1} />
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur2} />
            </div>
          </div>
        </div>
      </div>
      <div className="absolute flex h-[486.93px] items-center justify-center left-[525px] top-[-13px] w-[682.388px]" style={{ "--transform-inner-width": "1200", "--transform-inner-height": "22" } as React.CSSProperties}>
        <div className="-rotate-30 flex-none">
          <div className="blur-[100px] h-[161px] relative rounded-[37.101px] w-[695px]" data-name="blur">
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none rounded-[37.101px]">
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur} />
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur1} />
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur2} />
            </div>
          </div>
        </div>
      </div>
      <div className="absolute flex h-[288.679px] items-center justify-center left-[-135px] top-[824px] w-[712.871px]" style={{ "--transform-inner-width": "1200", "--transform-inner-height": "22" } as React.CSSProperties}>
        <div className="flex-none rotate-[-10.83deg]">
          <div className="blur-[100px] h-[161px] relative rounded-[37.101px] w-[695px]" data-name="blur">
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none rounded-[37.101px]">
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur} />
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur1} />
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur2} />
            </div>
          </div>
        </div>
      </div>
      <div className="absolute flex h-[241.988px] items-center justify-center left-[750px] top-[834px] w-[709.154px]" style={{ "--transform-inner-width": "1200", "--transform-inner-height": "22" } as React.CSSProperties}>
        <div className="flex-none rotate-[-6.79deg]">
          <div className="blur-[100px] h-[161px] relative rounded-[37.101px] w-[695px]" data-name="blur">
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none rounded-[37.101px]">
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur} />
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur1} />
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur2} />
            </div>
          </div>
        </div>
      </div>
      <div className="absolute flex h-[346px] items-center justify-center left-[1092px] top-[429px] w-[295.605px]" style={{ "--transform-inner-width": "1200", "--transform-inner-height": "22" } as React.CSSProperties}>
        <div className="flex-none rotate-[126.48deg]">
          <div className="blur-[100px] h-[109.05px] relative rounded-[37.101px] w-[349.69px]" data-name="blur">
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none rounded-[37.101px]">
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur} />
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur1} />
              <img alt="" className="absolute max-w-none object-cover rounded-[37.101px] size-full" src={imgBlur2} />
            </div>
          </div>
        </div>
      </div>
      <Group3 />
      <div className="-translate-x-1/2 -translate-y-1/2 absolute left-[calc(50%-54px)] size-[36px] top-1/2" data-name="Logo">
        <svg className="absolute block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 36 36">
          <g id="Logo">
            <path d="M20 0H36V16H20V0Z" fill="var(--fill-0, #BA43CE)" />
            <path d="M20 20H36V36H20V20Z" fill="var(--fill-0, #BA43CE)" />
            <path d="M0 0H16V36H0V0Z" fill="var(--fill-0, #BA43CE)" />
          </g>
        </svg>
      </div>
      <div className="absolute h-[1628px] left-[-388px] top-[-280px] w-[2108px]">
        <svg className="absolute block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 2108 1628">
          <ellipse cx="1054" cy="814" fill="var(--fill-0, #E5ECFF)" id="Ellipse 13" rx="1054" ry="814" />
        </svg>
      </div>
      <div className="absolute bg-white h-[653px] left-[436px] rounded-[19px] top-[183px] w-[602px]" />
      <p className="-translate-x-1/2 absolute font-['Inter:Semi_Bold',sans-serif] font-semibold leading-[normal] left-[742px] not-italic text-[32px] text-black text-center top-[322px] whitespace-nowrap">Welcome Back</p>
      <Group1 />
      <div className="absolute h-[47px] left-[473px] top-[652px] w-[538px]" data-name="Component 4">
        <div className="absolute bg-[#0f172a] inset-0 rounded-[7px]" />
        <p className="absolute font-['Inter:Bold',sans-serif] font-bold inset-[29.79%_45.17%_29.79%_44.98%] leading-[normal] not-italic text-[16px] text-center text-white whitespace-nowrap">Sign in</p>
      </div>
      <p className="-translate-x-1/2 absolute font-['Inter:Regular',sans-serif] font-normal leading-[normal] left-[741.5px] not-italic text-[#64748b] text-[18px] text-center top-[372px] whitespace-nowrap">Sign in to your FinWise account</p>
      <p className="-translate-x-1/2 absolute font-['Inter:Regular',sans-serif] font-normal leading-[normal] left-[740.5px] not-italic text-[#0f172a] text-[18px] text-center top-[738px] whitespace-nowrap">Forgot your password?</p>
      <p className="-translate-x-1/2 absolute font-['Inter:Regular',sans-serif] font-normal leading-[normal] left-[708.5px] not-italic text-[#64749a] text-[18px] text-center top-[792px] whitespace-nowrap">Don’t have an account?</p>
      <p className="-translate-x-1/2 absolute font-['Inter:Regular',sans-serif] font-normal leading-[normal] left-[849px] not-italic text-[#0f172a] text-[18px] text-center top-[792px] whitespace-nowrap">Sign up</p>
      <button className="absolute block cursor-pointer h-[75px] left-[485px] top-[545px] w-[502px]" data-name="Password">
        <Frame />
        <p className="absolute font-['Inter:Semi_Bold',sans-serif] font-semibold inset-[0_82.87%_76%_0] leading-none not-italic text-[18px] text-black text-left whitespace-nowrap">Password</p>
      </button>
      <button className="absolute block cursor-pointer h-[75px] left-[485px] top-[432px] w-[502px]" data-name="Email">
        <Frame1 />
        <p className="absolute font-['Inter:Semi_Bold',sans-serif] font-semibold inset-[0_90.64%_76%_0] leading-none not-italic text-[18px] text-black text-left whitespace-nowrap">Email</p>
      </button>
    </div>
  );
}