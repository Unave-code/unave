import Script from 'next/script'
import React from 'react'

/** The Tawk.to property and widget for the site's live chat. */
const TAWK_SRC = 'https://embed.tawk.to/6b1146f1e2258aa1a44587e4/1k8tqntbn'

/**
 * Tawk.to live chat: the bubble bottom right that lets a visitor message the
 * kitchen without an account. Loaded after the page is idle so it never slows
 * the first paint, and only in production so local runs open no chats.
 */
export const TawkChat: React.FC = () => {
  if (process.env.NODE_ENV !== 'production') return null

  return (
    <Script id="tawk-to" strategy="lazyOnload">
      {`var Tawk_API=Tawk_API||{},Tawk_LoadStart=new Date();(function(){var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];s1.async=true;s1.src='${TAWK_SRC}';s1.charset='UTF-8';s1.setAttribute('crossorigin','*');s0.parentNode.insertBefore(s1,s0);})();`}
    </Script>
  )
}
