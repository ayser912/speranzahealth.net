import { createElement, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Icon, Txt } from './kit';
import { C, R } from './theme';

/**
 * A YouTube or Instagram player that loads only after a tap (nothing is fetched from the video site before that,
 * as on the website). The player page is given the website as its origin, which YouTube requires for embeds.
 */
export function VideoFrame({ embed, title, aspect = 16 / 9, autoLoad = false }: { embed: string; title: string; aspect?: number; autoLoad?: boolean }) {
  const [on, setOn] = useState(autoLoad);
  if (!on) {
    return (
      <Pressable onPress={() => setOn(true)} accessibilityRole="button" accessibilityLabel={`Play: ${title}`}
        style={{ aspectRatio: aspect, borderRadius: R.lg, backgroundColor: C.noir, alignItems: 'center', justifyContent: 'center', gap: 10, overflow: 'hidden' }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="play" size={28} color={C.noir} />
        </View>
        <Txt v="small" color={C.onDark}>Tap to load the video</Txt>
      </Pressable>
    );
  }
  const src = embed.includes('youtube') && !embed.includes('autoplay') ? `${embed}${embed.includes('?') ? '&' : '?'}autoplay=1&rel=0&playsinline=1` : embed;
  if (Platform.OS === 'web') {
    return (
      <View style={{ aspectRatio: aspect, borderRadius: R.lg, overflow: 'hidden', backgroundColor: '#000' }}>
        {createElement('iframe', { src, title, style: { border: 0, width: '100%', height: '100%' }, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullScreen: true })}
      </View>
    );
  }
  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%}</style></head>
<body><iframe src="${src}" title="${title.replace(/"/g, '&quot;')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></body></html>`;
  return (
    <View style={{ aspectRatio: aspect, borderRadius: R.lg, overflow: 'hidden', backgroundColor: '#000' }}>
      <WebView
        source={{ html, baseUrl: 'https://speranzahealth.net' }}
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        style={{ backgroundColor: '#000' }}
        setSupportMultipleWindows={false}
      />
    </View>
  );
}
