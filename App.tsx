import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView,
  StatusBar, StyleSheet, Image, Alert, Platform, Animated, PanResponder
} from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { supabase, isSupabaseConfigured } from "./src/lib/supabase";
import type { Session } from "@supabase/supabase-js";

WebBrowser.maybeCompleteAuthSession();

type Tab = "Beranda" | "Chat" | "Cari" | "Profil" | "Pengaturan" | "About";
const C = { bg:"#080611", purple:"#A855F7", lilac:"#D8B4FE", white:"#FBF7FF", muted:"#B9AFC8", line:"rgba(220,190,255,0.25)" };

const chats = [
  {id:"yana",name:"Yana",handle:"@yana",preview:"Aku udah sampai nih 😁",time:"15.24",streak:100,color:"#D8B4FE",avatar:"🌙",unread:"3"},
  {id:"ummu",name:"Ummu",handle:"@ummu",preview:"Oke, nanti aku kabarin ya",time:"14.50",streak:65,color:"#FBBF24",avatar:"✨",unread:"1"},
  {id:"rizky",name:"Rizkyy",handle:"@rizkyy",preview:"Santai aja bro 👍",time:"13.37",streak:12,color:"#67E8F9",avatar:"🪐"},
  {id:"dinda",name:"Dinda",handle:"@dinda",preview:"Makasih yaa 🙏",time:"12.21",streak:28,color:"#F9A8D4",avatar:"🌸"},
  {id:"fahri",name:"Fahri",handle:"@fahri",preview:"Deal bro 👍",time:"10.18",streak:21,color:"#86EFAC",avatar:"🌌"},
];

function Glass({children, style, intensity=45}:any) {
  return <View style={[styles.glassShell, style]}>
    <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />
    <LinearGradient colors={["rgba(255,255,255,0.19)","rgba(168,85,247,0.09)","rgba(15,8,28,0.30)"]} style={StyleSheet.absoluteFill} />
    {children}
  </View>;
}
function Logo({size=42}: {size?:number}) {
  return <View style={{width:size,height:size,overflow:"hidden",borderRadius:size*.22,backgroundColor:"#10071D",alignItems:"center",justifyContent:"center"}}>
    <Image source={require("./assets/taya-logo.jpg")} resizeMode="contain" style={{width:size*.93,height:size*.86}} />
  </View>;
}
function Flame({n,color}: {n:number;color:string}) {
  const rank = n>=1000?"ASCENDANT":n>=500?"ETERNAL":n>=300?"MYTHIC":n>=200?"LEGEND":n>=100?"EPIC":n>=60?"RARE":"ACTIVE";
  return <View style={{alignItems:"flex-end"}}>
    <Text style={{color,fontWeight:"900",fontSize:15}}>🔥 {n}</Text>
    <Text style={{color,fontSize:8,fontWeight:"900",letterSpacing:1}}>{rank}</Text>
  </View>;
}
function TopBar({onSettings,onSearch}:any) {
  return <View style={styles.topbar}>
    <View style={{flexDirection:"row",alignItems:"center",gap:9}}><Logo size={38}/><View><Text style={styles.brand}>Taya<Text style={{color:C.purple}}>Widget</Text></Text><Text style={styles.tagline}>YOUR SPACE, YOUR IDENTITY</Text></View></View>
    <View style={{flex:1}}/>
    <TouchableOpacity style={styles.topIcon} onPress={onSearch}><Text style={styles.topIconText}>⌕</Text></TouchableOpacity>
    <TouchableOpacity style={styles.topIcon} onPress={()=>Alert.alert("Notifikasi","Notifikasi akan diaktifkan setelah backend terhubung.")}><Text style={styles.topIconText}>♧</Text></TouchableOpacity>
    <TouchableOpacity style={styles.topIcon} onPress={onSettings}><Text style={styles.topIconText}>⚙</Text></TouchableOpacity>
  </View>;
}
function BottomNav({tab,setTab}:any) {
  const items=[["Beranda","⌂"],["Chat","◌"],["Buat","＋"],["Cari","⌕"],["Profil","♙"]];
  const [w,setW]=useState(0);
  const iw=w/5;
  const x=useRef(new Animated.Value(0)).current;
  const idx=Math.max(0,items.findIndex(([n]:any)=>n===tab));
  useEffect(()=>{ if(iw) Animated.spring(x,{toValue:idx*iw,useNativeDriver:true,bounciness:6}).start(); },[idx,iw]);
  const pick=(px:number)=>{
    const i=Math.min(4,Math.max(0,Math.floor(px/iw)));
    const name=items[i][0];
    if(name==="Buat"){ Alert.alert("Buat konten","Form postingan dan story akan diaktifkan pada tahap fitur berikutnya."); Animated.spring(x,{toValue:idx*iw,useNativeDriver:true}).start(); }
    else setTab(name);
  };
  const pan=useRef(PanResponder.create({
    onStartShouldSetPanResponder:()=>true,
    onMoveShouldSetPanResponder:()=>true,
    onPanResponderGrant:(e)=>{ if(iw) x.setValue(Math.min(w-iw,Math.max(0,e.nativeEvent.locationX-iw/2))); },
    onPanResponderMove:(e)=>{ if(iw) x.setValue(Math.min(w-iw,Math.max(0,e.nativeEvent.locationX-iw/2))); },
    onPanResponderRelease:(e)=>{ if(iw) pick(e.nativeEvent.locationX); },
  })).current;
  return <View style={styles.navWrap}><Glass style={styles.navGlass} intensity={65}>
    <View style={{flex:1,flexDirection:"row"}} onLayout={e=>setW(e.nativeEvent.layout.width)} {...pan.panHandlers}>
      {iw>0&&<Animated.View style={[styles.navPill,{width:iw-8,transform:[{translateX:Animated.add(x,4)}]}]}/>}
      {items.map(([name,icon]:any)=>{
        const active=tab===name;
        return <View key={name} style={styles.navItem} pointerEvents="none">
          <Text style={[styles.navIcon,active&&styles.activeText,name==="Buat"&&styles.createIcon]}>{icon}</Text>
          <Text style={[styles.navLabel,active&&styles.activeText]}>{name}</Text>
        </View>;
      })}
    </View>
  </Glass></View>;
}
function ScreenTitle({title,subtitle}:any){return <View style={{gap:4,marginBottom:5}}><Text style={styles.screenTitle}>{title}</Text>{!!subtitle&&<Text style={styles.muted}>{subtitle}</Text>}</View>}

function Home({setTab}:any) {
  return <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
    <LinearGradient colors={["#3A1760","#1A1030","#100A1B"]} style={styles.hero}>
      <View style={{flex:1}}>
        <Text style={styles.eyebrow}>YOUR SPACE • YOUR IDENTITY</Text>
        <Text style={styles.heroTitle}>Selamat datang,{"\n"}<Text style={{color:"#D8B4FE"}}>Tama</Text> 💜</Text>
        <Text style={styles.heroSub}>Tempat berbagi cerita dan terhubung dengan teman.</Text>
      </View>
      <View style={styles.heroOrb}><Text style={{fontSize:48}}>🌙</Text></View>
    </LinearGradient>
    <View style={styles.rowBetween}><Text style={styles.sectionTitle}>Story teman</Text><TouchableOpacity onPress={()=>Alert.alert("Story","Unggah story akan tersedia setelah fitur media aktif.")}><Text style={styles.purpleText}>Lihat semua</Text></TouchableOpacity></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:13}}>
      {["＋","🌙","✨","🪐","🌸","🌌"].map((v,i)=><TouchableOpacity key={i} style={{alignItems:"center",width:65}} onPress={()=>Alert.alert("Story","Fitur story sedang disiapkan.")}>
        <View style={[styles.storyCircle,i===0&&{borderStyle:"dashed"}]}><Text style={{fontSize:i===0?32:27,color:C.lilac}}>{v}</Text></View>
        <Text style={styles.storyName}>{["Cerita","Yana","Ummu","Rizkyy","Dinda","Fahri"][i]}</Text>
      </TouchableOpacity>)}
    </ScrollView>
    <Glass style={styles.composer}><Text style={{fontSize:24}}>🌙</Text><Text style={styles.composerText}>Apa yang sedang kamu pikirkan?</Text><Text style={{fontSize:22,color:C.lilac}}>➤</Text></Glass>
    <Text style={styles.sectionTitle}>Terbaru</Text>
    <Glass style={styles.post}>
      <View style={styles.postHead}><View style={styles.avatar}><Text style={{fontSize:24}}>🌙</Text></View><View style={{flex:1}}><Text style={styles.name}>Yana 💜</Text><Text style={styles.muted}>@yana · 2 jam yang lalu</Text></View><Text style={styles.muted}>•••</Text></View>
      <Text style={styles.postCaption}>Langit malam selalu punya cerita... ✨💜</Text>
      <LinearGradient colors={["#32105A","#160E2B","#3C1B65"]} style={styles.postArt}><Text style={{fontSize:54}}>🌕</Text><Text style={styles.postArtLabel}>MIDNIGHT PURPLE</Text><Text style={styles.muted}>A little moment, a lasting memory.</Text></LinearGradient>
      <View style={styles.postActions}><Text style={styles.action}>♥  128</Text><Text style={styles.action}>○  24</Text><Text style={styles.action}>↗  Bagikan</Text><Text style={styles.action}>♧</Text></View>
    </Glass>
    <Glass style={styles.post}><View style={styles.postHead}><View style={styles.avatar}><Text style={{fontSize:24}}>✨</Text></View><View style={{flex:1}}><Text style={styles.name}>Ummu</Text><Text style={styles.muted}>@ummu · 5 jam yang lalu</Text></View></View><Text style={styles.postCaption}>Tetap semangat, walau dunia terasa berat. 💪💜</Text><View style={styles.quote}><Text style={{color:C.lilac,fontSize:23}}>“</Text><Text style={styles.quoteText}>Karena kamu tidak sendirian...</Text></View><View style={styles.postActions}><Text style={styles.action}>♥  87</Text><Text style={styles.action}>○  15</Text><Text style={styles.action}>↗  Bagikan</Text></View></Glass>
  </ScrollView>;
}
function Chat({openChat}:any) {
 const [q,setQ]=useState("");
const [streaks,setStreaks]=useState<any>({});useEffect(()=>{AsyncStorage.getItem('streaks').then(v=>{if(v)setStreaks(JSON.parse(v));});},[]);
 const filtered=useMemo(()=>chats.filter(c=>c.name.toLowerCase().includes(q.toLowerCase())),[q]);
 return <ScrollView contentContainerStyle={styles.page}>
  <ScreenTitle title="Pesan" subtitle="Percakapan dan TayaFlame kamu"/>
  <TextInput value={q} onChangeText={setQ} placeholder="Cari teman..." placeholderTextColor="#9C8EAD" style={styles.search}/>
  {filtered.map(c=><TouchableOpacity key={c.id} onPress={()=>openChat(c)}><Glass style={styles.chatRow}>
    <View style={styles.chatAvatar}><Text style={{fontSize:26}}>{c.avatar}</Text><View style={styles.online}/></View>
    <View style={{flex:1,gap:4}}><Text style={styles.name}>{c.name}</Text><Text style={styles.muted} numberOfLines={1}>{c.preview}</Text></View>
    <View style={{alignItems:"flex-end",gap:5}}><Text style={styles.muted}>{c.time}</Text><Flame n={streaks[c.id]?.s||0} color={c.color}/></View>
  </Glass></TouchableOpacity>)}
  <Glass style={styles.note}><Text style={styles.noteTitle}>🔥 TayaFlame</Text><Text style={styles.muted}>Setiap percakapan punya hitungan streak sendiri. Semakin tinggi level, semakin unik evolusi apinya.</Text></Glass>
 </ScrollView>;
}
function Search({}:any) {
 const [q,setQ]=useState("");
 return <ScrollView contentContainerStyle={styles.page}><ScreenTitle title="Temukan teman" subtitle="Cari akun berdasarkan nama atau username."/><TextInput value={q} onChangeText={setQ} placeholder="Cari username..." placeholderTextColor="#9C8EAD" style={styles.search}/><Glass style={styles.note}><Text style={styles.noteTitle}>Jelajahi TayaWidget</Text><Text style={styles.muted}>{q?`Pencarian “${q}” akan menampilkan akun setelah database terhubung.`:"Temukan teman baru dan mulai percakapan."}</Text></Glass></ScrollView>;
}
function Profile({setTab}:any) {
 return <ScrollView contentContainerStyle={styles.page}>
  <LinearGradient colors={["#51217A","#211033","#110B1D"]} style={styles.profileCover}><Text style={styles.coverLabel}>TAYAWIDGET PROFILE</Text><Text style={{fontSize:35}}>🌌</Text></LinearGradient>
  <Glass style={styles.profileCard}><View style={styles.bigAvatar}><Text style={{fontSize:48}}>🌙</Text></View><Text style={styles.profileName}>Tama_ID</Text><Text style={styles.muted}>@rhmdprtma</Text><Text style={styles.profileBio}>Keep Going, Never Give Up 💜{"\n"}by Tama-ID</Text><TouchableOpacity style={styles.outlineButton} onPress={()=>Alert.alert("Edit Profil","Pengaturan avatar anime, foto sendiri, sampul, bio, dan warna profil akan diaktifkan pada tahap berikutnya.")}><Text style={styles.outlineText}>✎  Edit Profil</Text></TouchableOpacity></Glass>
  <View style={styles.stats}>{[["0","Postingan"],["0","Pengikut"],["0","Mengikuti"]].map(([n,l])=><View key={l} style={{alignItems:"center"}}><Text style={styles.statNum}>{n}</Text><Text style={styles.muted}>{l}</Text></View>)}</View>
  <TouchableOpacity onPress={()=>setTab("Pengaturan")}><Glass style={styles.settingRow}><Text style={styles.settingIcon}>⚙</Text><Text style={styles.name}>Pengaturan akun</Text><Text style={styles.muted}>›</Text></Glass></TouchableOpacity>
 </ScrollView>;
}
function Settings({setTab}:any) {
 const rows=[["♙","Edit profil","Atur foto, avatar, bio, dan sampul"],["🔒","Privasi dan keamanan","Kontrol akun dan visibilitas"],["♧","Notifikasi","Atur pemberitahuan"],["◈","Tampilan","Liquid Glass dan aksen ungu"],["ⓘ","About TayaWidget","Informasi aplikasi dan kredit"]];
 return <ScrollView contentContainerStyle={styles.page}><ScreenTitle title="Pengaturan" subtitle="Atur pengalaman TayaWidget kamu."/>
  {rows.map(([ic,t,d])=><TouchableOpacity key={t} onPress={()=>t.startsWith("About")?setTab("About"):Alert.alert(t,"Pengaturan ini akan diaktifkan pada tahap pengembangan berikutnya.")}><Glass style={styles.settingRow}><Text style={styles.settingIcon}>{ic}</Text><View style={{flex:1,gap:3}}><Text style={styles.name}>{t}</Text><Text style={styles.muted}>{d}</Text></View><Text style={styles.muted}>›</Text></Glass></TouchableOpacity>)}
  <TouchableOpacity onPress={()=>Alert.alert("Keluar akun","Yakin ingin keluar?",[{text:"Batal",style:"cancel"},{text:"Keluar",style:"destructive",onPress:async()=>{await supabase?.auth.signOut();}}])}><Glass style={styles.settingRow}><Text style={styles.settingIcon}>↪</Text><Text style={styles.name}>Keluar dari akun</Text></Glass></TouchableOpacity>
  <Text style={styles.version}>TayaWidget v0.3.1 · by Tama-ID</Text>
 </ScrollView>;
}
function About() {
 return <ScrollView contentContainerStyle={styles.page}>
  <View style={{alignItems:"center",gap:10,marginTop:20}}><Logo size={90}/><Text style={styles.aboutBrand}>Taya<Text style={{color:C.purple}}>Widget</Text></Text><Text style={styles.muted}>Your Space, Your Identity</Text><Text style={styles.version}>Versi 0.2.0 · Social app starter</Text></View>
  <Glass style={styles.note}><Text style={styles.noteTitle}>Tentang aplikasi</Text><Text style={styles.muted}>TayaWidget adalah ruang sosial untuk berbagi cerita, membuat postingan, menemukan teman, dan berkomunikasi. Dibangun dengan identitas visual Liquid Glass bernuansa ungu.</Text></Glass>
  <Glass style={styles.note}><Text style={styles.noteTitle}>Dibuat oleh</Text><Text style={styles.creditName}>Rahmad Pratama</Text><Text style={styles.muted}>Founder & Developer</Text><View style={styles.hairline}/><Text style={styles.creditName}>Apriliana</Text><Text style={styles.muted}>Special Thanks</Text><View style={styles.hairline}/><Text style={styles.muted}>Brand & Project</Text><Text style={styles.name}>Tama-ID</Text></Glass>
  <Text style={styles.version}>© 2026 Tama-ID. All rights reserved.</Text>
 </ScrollView>;
}
function ChatDetail({person,onBack}:any) {
const [msg,setMsg]=useState("");
const [list,setList]=useState<any[]>([]);
const [streaks,setStreaks]=useState<any>({});const streak=streaks[person.id]?.s||0;const lastDay=streaks[person.id]?.d||'';
useEffect(()=>{AsyncStorage.getItem('streaks').then(v=>{if(v){const d=JSON.parse(v);setStreaks(d);}});},[]);
const kirim=()=>{if(msg.trim()){setList([...list,msg]);const t=new Date().toDateString();if(t!=lastDay){const y=new Date (Date.now()-86400000).toDateString();const ns=lastDay==y?streak+1:1;const baru={...streaks,[person.id]:{s:ns,d:t}};setStreaks(baru);AsyncStorage.setItem('streaks',JSON.stringify(baru));}setMsg("");}};
 return <View style={{flex:1,padding:16,gap:14}}>
  <View style={styles.detailHeader}><TouchableOpacity onPress={onBack}><Text style={styles.purpleText}>‹ Kembali</Text></TouchableOpacity><Text style={styles.name}>{person.name}</Text><Flame n={streak} color={person.color}/></View>
  <Glass style={styles.note}><Text style={styles.noteTitle}>🔥 TayaFlame {streak}</Text><Text style={styles.muted}>Streak ini khusus untuk percakapan kamu dengan {person.name}. Naik 1 tiap hari kamu kirim pesan, reset kalau bolong sehari.</Text></Glass>
  <View style={{flex:1,justifyContent:"center",alignItems:"center",gap:8}}><Text style={{fontSize:48}}>💬</Text><Text style={styles.name}>Percakapan dengan {person.name}</Text><Text style={styles.muted}>Chat realtime akan aktif setelah Supabase terhubung.</Text></View>
{list.map((m,i)=>(<Text key={i} style={[styles.note,{color:'#fff',alignSelf:'flex-end',backgroundColor:'rgba(167,139,250,0.35)',borderRadius:18,overflow:'hidden',marginVertical:4,borderWidth:1,borderColor:'rgba(255,255,255,0.28)'}]}>{m+' '+String.fromCharCode(10003,10003)}</Text>))}
  <Glass style={styles.composer}><TextInput style={styles.composerText} value={msg} onChangeText={setMsg} placeholder="Tulis pesan" /><Text style={{color:C.lilac,fontSize:20}} onPress={kirim}>➤</Text></Glass>
 </View>;
}

function AuthScreen() {
 const [email,setEmail]=useState("");
 const [otp,setOtp]=useState("");
 const [step,setStep]=useState<"email"|"otp">("email");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const redirectTo=Linking.createURL("auth/callback");
 const sendOtp=async()=>{
  const clean=email.trim().toLowerCase();
  if(!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)){setMessage("Masukkan alamat email yang valid.");return;}
  if(!supabase){setMessage("Supabase belum dikonfigurasi. Periksa file .env.");return;}
  setBusy(true);setMessage("");
  const {error}=await supabase.auth.signInWithOtp({email:clean,options:{shouldCreateUser:true}});
  setBusy(false);
  if(error){setMessage(error.message);return;}
  setStep("otp");setMessage("Kode verifikasi telah diminta. Periksa inbox dan folder spam.");
 };
 const verifyOtp=async()=>{
  if(!supabase)return;
  const token=otp.replace(/\D/g,"").slice(0,6);
  if(token.length!==6){setMessage("Masukkan kode OTP 6 digit.");return;}
  setBusy(true);setMessage("");
  const {error}=await supabase.auth.verifyOtp({email:email.trim().toLowerCase(),token,type:"email"});
  setBusy(false);
  if(error){setMessage(error.message);return;}
 };
 const googleLogin=async()=>{
  if(!supabase){setMessage("Supabase belum dikonfigurasi. Periksa file .env.");return;}
  setBusy(true);setMessage("");
  try{
   const {data,error}=await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo,skipBrowserRedirect:true}});
   if(error)throw error;
   if(!data.url)throw new Error("URL login Google tidak tersedia.");
   const result=await WebBrowser.openAuthSessionAsync(data.url,redirectTo);
   if(result.type==="success" && result.url){
    const callback=new URL(result.url);
    const code=callback.searchParams.get("code");
    if(code){
     const {error:exchangeError}=await supabase.auth.exchangeCodeForSession(code);
     if(exchangeError)throw exchangeError;
    } else {
     const hash=new URLSearchParams(callback.hash.replace(/^#/,""));
     const access_token=hash.get("access_token"), refresh_token=hash.get("refresh_token");
     if(access_token && refresh_token){
      const {error:setError}=await supabase.auth.setSession({access_token,refresh_token});
      if(setError)throw setError;
     } else throw new Error("Callback Google tidak membawa kode sesi. Periksa URL redirect Supabase.");
    }
   } else if(result.type==="cancel" || result.type==="dismiss") {
    setMessage("Login Google dibatalkan.");
   }
  }catch(e:any){setMessage(e?.message||"Login Google gagal.");}
  finally{setBusy(false);}
 };
 return <SafeAreaView style={styles.safe}>
  <StatusBar barStyle="light-content" />
  <View style={{flex:1,justifyContent:"center",padding:24,gap:18}}>
   <View style={{alignItems:"center",gap:10,marginBottom:12}}><Logo size={86}/><Text style={styles.aboutBrand}>Taya<Text style={{color:C.purple}}>Widget</Text></Text><Text style={styles.muted}>Your Space, Your Identity</Text></View>
   <Glass style={{padding:20,gap:14}}>
    <Text style={styles.sectionTitle}>{step==="email"?"Selamat datang":"Verifikasi email"}</Text>
    <Text style={styles.muted}>{step==="email"?"Masuk atau buat akun dengan email, atau lanjutkan menggunakan Google.":"Masukkan kode OTP 6 digit yang dikirim ke "+email+"."}</Text>
    {step==="email"? <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Alamat email" placeholderTextColor="#9C8EAD" style={styles.search}/>:
     <TextInput value={otp} onChangeText={setOtp} keyboardType="number-pad" maxLength={6} placeholder="Kode OTP 6 digit" placeholderTextColor="#9C8EAD" style={styles.search}/>}
    <TouchableOpacity disabled={busy} onPress={step==="email"?sendOtp:verifyOtp} style={{backgroundColor:"#8B5CF6",padding:15,borderRadius:15,alignItems:"center",opacity:busy?.6:1}}>
     <Text style={{color:"white",fontWeight:"900"}}>{busy?"Memproses...":step==="email"?"Kirim kode OTP":"Verifikasi & masuk"}</Text>
    </TouchableOpacity>
    {step==="otp"&&<TouchableOpacity disabled={busy} onPress={()=>{setStep("email");setOtp("");setMessage("");}}><Text style={styles.purpleText}>Ganti email</Text></TouchableOpacity>}
    <View style={{height:1,backgroundColor:C.line}}/>
    <TouchableOpacity disabled={busy} onPress={googleLogin} style={{padding:14,borderRadius:15,borderWidth:1,borderColor:C.line,alignItems:"center",opacity:busy?.6:1}}>
     <Text style={{color:C.white,fontWeight:"800"}}>G  Lanjutkan dengan Google</Text>
    </TouchableOpacity>
    {!!message&&<Text style={[styles.muted,{color:message.toLowerCase().includes("gagal")||message.toLowerCase().includes("valid")?"#FCA5A5":"#D8B4FE"}]}>{message}</Text>}
   </Glass>
   {!isSupabaseConfigured&&<Text style={{color:"#FCA5A5",textAlign:"center",fontSize:12}}>Konfigurasi Supabase belum diisi (.env).</Text>}
   <Text style={[styles.version,{textAlign:"center"}]}>Dengan melanjutkan, kamu menyetujui penggunaan layanan TayaWidget.</Text>
  </View>
 </SafeAreaView>;
}

export default function App() {
 const [session,setSession]=useState<Session|null>(null);
 const [authLoading,setAuthLoading]=useState(true);
 const [detail,setDetail]=useState<any>(null);
 const [tab,setTab]=useState<Tab>("Beranda");
 useEffect(()=>{
  if(!supabase){setAuthLoading(false);return;}
  supabase.auth.getSession().then(({data})=>{setSession(data.session);setAuthLoading(false);});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,newSession)=>{setSession(newSession);setAuthLoading(false);});
  return ()=>subscription.unsubscribe();
 },[]);

 if(authLoading)return <SafeAreaView style={styles.safe}><Text style={{color:C.white,textAlign:"center",marginTop:80}}>Memuat TayaWidget...</Text></SafeAreaView>;

 if(!session)return <AuthScreen/>;
 const goSettings=()=>setTab("Pengaturan");
 return <SafeAreaView style={styles.safe}>
  <StatusBar barStyle="light-content" />
  <TopBar onSettings={goSettings} onSearch={()=>setTab("Cari")}/>
  {detail?<ChatDetail person={detail} onBack={()=>setDetail(null)}/>:<View style={{flex:1}}>
   {tab==="Beranda"&&<Home setTab={setTab}/>}
   {tab==="Chat"&&<Chat openChat={setDetail}/>}
   {tab==="Cari"&&<Search/>}
   {tab==="Profil"&&<Profile setTab={setTab}/>}
   {tab==="Pengaturan"&&<Settings setTab={setTab}/>}
   {tab==="About"&&<About/>}
  </View>}
  {!detail&&<BottomNav tab={tab} setTab={setTab}/>}
 </SafeAreaView>;
}
const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:C.bg},
 topbar:{height:66,paddingHorizontal:16,flexDirection:"row",alignItems:"center",gap:8,borderBottomWidth:1,borderBottomColor:"rgba(216,180,254,0.12)"},
 brand:{color:C.white,fontSize:20,fontWeight:"900",letterSpacing:-.5},tagline:{color:"#BCA8D0",fontSize:8,letterSpacing:1.4,marginTop:2},
 topIcon:{width:35,height:35,borderRadius:18,backgroundColor:"rgba(255,255,255,0.08)",borderWidth:1,borderColor:C.line,alignItems:"center",justifyContent:"center"},topIconText:{color:C.lilac,fontSize:23},
 page:{padding:16,paddingBottom:26,gap:15},
 glassShell:{overflow:"hidden",borderRadius:22,borderWidth:1,borderColor:"rgba(235,215,255,0.35)",backgroundColor:"rgba(43,25,63,0.30)",shadowColor:"#A855F7",shadowOpacity:.22,shadowRadius:15,shadowOffset:{width:0,height:5},elevation:7},
 hero:{borderRadius:25,padding:20,minHeight:166,flexDirection:"row",alignItems:"center",overflow:"hidden",borderWidth:1,borderColor:"rgba(216,180,254,0.55)"},
 eyebrow:{color:"#E9D5FF",fontSize:9,fontWeight:"900",letterSpacing:1.8},heroTitle:{color:"white",fontSize:28,fontWeight:"900",marginTop:12},heroSub:{color:"#E2D5EF",fontSize:12,lineHeight:18,marginTop:7,maxWidth:220},heroOrb:{width:82,height:82,borderRadius:42,backgroundColor:"rgba(216,180,254,0.14)",borderWidth:1,borderColor:"rgba(255,255,255,0.35)",alignItems:"center",justifyContent:"center"},
 rowBetween:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},sectionTitle:{color:C.white,fontSize:17,fontWeight:"900"},purpleText:{color:C.lilac,fontWeight:"800",fontSize:12},
 storyCircle:{width:62,height:62,borderRadius:31,borderWidth:2,borderColor:"#C084FC",backgroundColor:"rgba(168,85,247,0.18)",alignItems:"center",justifyContent:"center"},storyName:{color:"#E9D5FF",fontSize:10,marginTop:5},
 composer:{padding:13,flexDirection:"row",alignItems:"center",gap:10,borderRadius:24},composerText:{color:"#C7B9D5",fontSize:13,flex:1},
 post:{padding:13,gap:12,borderRadius:23},postHead:{flexDirection:"row",alignItems:"center",gap:10},avatar:{width:42,height:42,borderRadius:22,backgroundColor:"#32164C",borderWidth:1.5,borderColor:"#C084FC",alignItems:"center",justifyContent:"center"},name:{color:C.white,fontWeight:"800",fontSize:14},muted:{color:C.muted,fontSize:11,lineHeight:16},postCaption:{color:"#F5ECFF",fontSize:14},postArt:{height:155,borderRadius:15,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:"rgba(216,180,254,.4)"},postArtLabel:{color:"#E9D5FF",fontSize:15,fontWeight:"900",letterSpacing:3,marginTop:4},postActions:{flexDirection:"row",justifyContent:"space-between"},action:{color:"#E9D5FF",fontWeight:"700",fontSize:12},
 navWrap:{paddingHorizontal:10,paddingTop:7,paddingBottom:6,backgroundColor:"rgba(8,6,17,.65)"},navGlass:{height:62,borderRadius:22,flexDirection:"row",alignItems:"center",justifyContent:"space-around"},navPill:{position:"absolute",top:6,bottom:6,borderRadius:17,backgroundColor:"rgba(216,180,254,0.22)",borderWidth:1,borderColor:"rgba(255,255,255,0.45)"},navItem:{flex:1,alignItems:"center",justifyContent:"center",gap:1},navIcon:{color:"#D1C3DF",fontSize:23},navLabel:{color:"#C4B5D3",fontSize:9},activeText:{color:"#D8B4FE"},createIcon:{fontSize:30,color:"#E9D5FF"},
 screenTitle:{color:C.white,fontSize:27,fontWeight:"900"},search:{color:"white",backgroundColor:"rgba(255,255,255,.08)",borderColor:C.line,borderWidth:1,borderRadius:16,paddingHorizontal:15,paddingVertical:13,fontSize:14},
 chatRow:{padding:12,flexDirection:"row",alignItems:"center",gap:11,borderRadius:19},chatAvatar:{width:52,height:52,borderRadius:27,backgroundColor:"rgba(168,85,247,.18)",borderWidth:1.5,borderColor:"#C084FC",alignItems:"center",justifyContent:"center"},online:{position:"absolute",right:0,bottom:1,width:11,height:11,borderRadius:6,backgroundColor:"#4ADE80",borderWidth:2,borderColor:"#1A1025"},note:{padding:16,gap:8,borderRadius:20},noteTitle:{color:"#E9D5FF",fontSize:16,fontWeight:"900"},profileCover:{height:130,borderRadius:22,padding:17,alignItems:"flex-end",justifyContent:"space-between",borderWidth:1,borderColor:C.line},coverLabel:{color:"#E9D5FF",fontSize:9,letterSpacing:2,fontWeight:"900"},profileCard:{alignItems:"center",padding:18,marginTop:-2,gap:6},bigAvatar:{width:100,height:100,borderRadius:50,backgroundColor:"#32164C",borderWidth:3,borderColor:"#C084FC",alignItems:"center",justifyContent:"center"},profileName:{color:"white",fontSize:21,fontWeight:"900"},profileBio:{color:"#E9D5FF",textAlign:"center",lineHeight:20,marginVertical:3},outlineButton:{borderWidth:1,borderColor:"#C084FC",paddingHorizontal:22,paddingVertical:8,borderRadius:20,marginTop:4},outlineText:{color:"#E9D5FF",fontWeight:"800"},stats:{flexDirection:"row",justifyContent:"space-around",padding:16,backgroundColor:"rgba(255,255,255,.07)",borderRadius:18},statNum:{color:"white",fontSize:20,fontWeight:"900"},settingRow:{padding:14,flexDirection:"row",alignItems:"center",gap:12,borderRadius:18},settingIcon:{fontSize:22,color:C.lilac,width:30,textAlign:"center"},version:{color:"#8E809E",fontSize:10,textAlign:"center",marginTop:5},aboutBrand:{color:"white",fontSize:29,fontWeight:"900"},creditName:{color:"white",fontSize:17,fontWeight:"900"},hairline:{height:1,backgroundColor:"rgba(255,255,255,.16)",marginVertical:5},detailHeader:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingVertical:8},quote:{flexDirection:"row",gap:10,alignItems:"center",backgroundColor:"rgba(255,255,255,.08)",padding:12,borderRadius:14},quoteText:{color:"#F3E8FF",fontStyle:"italic"}
});
