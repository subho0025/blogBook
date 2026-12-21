import type { ComponentPropsWithoutRef } from "react";

type LogoProps = Omit<ComponentPropsWithoutRef<"svg">, "children" | "viewBox">;

// Paths keep the wordmark independent of installed fonts and external assets.
const capitalB = "M0 0H106C173 0 212 26 212 75C212 105 194 125 171 136C208 145 228 170 228 205C228 260 188 284 118 284H0ZM65 52V112H105C133 112 141 100 141 82C141 61 127 52 104 52ZM65 163V230H112C140 230 153 219 153 197C153 176 139 163 112 163Z";
const roundO = "M104 0C167 0 208 45 208 109C208 174 167 219 104 219C41 219 0 174 0 109C0 45 41 0 104 0ZM104 52C75 52 60 76 60 109C60 144 75 167 104 167C133 167 148 144 148 109C148 76 133 52 104 52Z";

export function BlogBookLogo({
  className = "block h-9 w-auto text-foreground sm:h-11",
  ...props
}: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="94 74 2038 536"
      width="2038"
      height="536"
      className={className}
      role="img"
      aria-label="BlogBook"
      fill="currentColor"
      {...props}
    >
      <g fillRule="evenodd">
        <path transform="translate(105 237)" d={capitalB} />
        <path d="M353 235H415V521H353Z" />
        <path transform="translate(431 306)" d={roundO} />
        <path d="M793 309H853V477C853 544 813 579 744 579C706 579 675 567 655 552L678 509C696 522 718 531 743 531C778 531 793 515 793 485V471C779 487 759 494 736 494C685 494 648 455 648 398C648 341 685 303 736 303C760 303 781 312 793 327ZM751 353C724 353 707 373 707 399C707 425 724 445 751 445C777 445 794 426 794 399C794 372 777 353 751 353Z" />
        <path transform="translate(883 237) scale(.93 1)" d={capitalB} />
        <path transform="translate(1102 306) scale(.975 1)" d={roundO} />
        <path transform="translate(1316 306) scale(.985 1)" d={roundO} />
        <path d="M1536 235H1595V393L1659 312H1731L1650 404L1731 521H1659L1609 445L1595 461V521H1536Z" />
      </g>

      {/* The barrel follows the foreground. The ink and metal stay azure. */}
      <path fillRule="evenodd" d="M1843 356L2011 124Q2028 99 2070 126Q2110 153 2091 180L1921 407Q1888 367 1843 356ZM2021 151L1927 285C1909 310 1943 329 1960 305L2056 167C2073 142 2038 126 2021 151Z" />
      <g fill="#008FFF">
        <path d="M2028 111C2060 51 2139 101 2103 148Q2133 164 2108 194L2054 268Q2044 280 2033 305C2016 346 1982 319 2006 299L2035 272L2093 187Q2106 172 2096 164Q2097 147 2071 127Q2051 112 2028 111Z" />
        <path d="M1819 389L1839 361C1857 358 1905 385 1917 411L1897 438Q1889 445 1871 435L1876 428Q1857 412 1829 403L1825 410Q1812 398 1819 389Z" />
        <path d="M1727 592L1756 462Q1796 443 1829 405Q1855 412 1877 434Q1854 466 1849 518Q1784 540 1731 594L1802 499A13 13 0 1 0 1794 494Z" />
        <path d="M110 589C575 586 1470 585 1730 591L1730 595C1480 601 524 602 110 600C101 600 101 589 110 589Z" />
      </g>
    </svg>
  );
}

