(function () {
  if (window.__VEDU_EXT_V8__) return;
  window.__VEDU_EXT_V8__ = true;

  const style = document.createElement('style');
  style.textContent = `
    /* 1. Designer Classic Top Header Fix */
    .top {
      min-height: 62px !important;
      height: 62px !important;
      padding: 0 14px !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      background: rgba(20, 22, 34, 0.94) !important;
      backdrop-filter: blur(14px) !important;
      border-bottom: 1px solid rgba(167, 139, 250, 0.2) !important;
      position: sticky !important;
      top: 0 !important;
      z-index: 900 !important;
      flex-shrink: 0 !important;
    }
    .top .menu {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 40px !important;
      height: 40px !important;
      border-radius: 12px !important;
      font-size: 20px !important;
      color: #e4e7f5 !important;
    }
    .top .topname {
      font-size: 18px !important;
      font-weight: 700 !important;
      letter-spacing: 0.4px !important;
      background: linear-gradient(95deg, #9bb8ff 0%, #c9a0ff 55%, #f0abfc 100%) !important;
      -webkit-background-clip: text !important;
      -webkit-text-fill-color: transparent !important;
    }

    /* 2. Dropdown menu overlap fix */
    [role="menu"], .dropdown, .menu-popup, #chatMenu, #moreMenu {
      background: #1a1d2e !important;
      backdrop-filter: none !important;
      z-index: 9998 !important;
      border: 1px solid rgba(167, 139, 250, 0.35) !important;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.82) !important;
    }

    /* 3. Markdown & Code Copy Box */
    .vedu-md { line-height: 1.65; word-break: break-word; }
    .vedu-md p { margin: 0 0 10px 0; }
    .vedu-md p:last-child { margin-bottom: 0; }
    .vedu-md h1, .vedu-md h2, .vedu-md h3 { margin: 14px 0 8px 0; font-weight: 700; color: #e2d9ff; }
    .vedu-md ul, .vedu-md ol { margin: 6px 0 10px 0; padding-left: 22px; }
    .vedu-md li { margin-bottom: 4px; }
    .vedu-md strong { color: #ffffff; font-weight: 700; }
    .vedu-md code.vedu-inline {
      background: rgba(167, 139, 250, 0.16); color: #e9d5ff;
      padding: 2px 6px; border-radius: 5px; font-family: ui-monospace, monospace; font-size: 0.9em;
    }
    .vedu-code-wrap {
      margin: 10px 0; border-radius: 10px; overflow: hidden;
      background: #0f111a; border: 1px solid rgba(167, 139, 250, 0.25);
    }
    .vedu-code-head {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 12px; background: #191c2b; color: #aeb2c0; font-size: 12px;
    }
    .vedu-copy-btn {
      background: rgba(167, 139, 250, 0.18); color: #e9d5ff; border: none;
      border-radius: 6px; padding: 3px 10px; font-size: 12px; cursor: pointer;
    }
    .vedu-code-wrap pre {
      margin: 0; padding: 12px; overflow-x: auto; color: #eceef2;
      font-family: ui-monospace, monospace; font-size: 13px; line-height: 1.5;
    }

    /* 4. Designer Classic Welcome Cards */
    .welcome { padding: 0 16px !important; margin-top: 6vh !important; }
    .welcome > h1, .welcome > p { display: none !important; }
    #vedu-home-stage {
      width: 100%; max-width: 640px; margin: 0 auto;
      display: flex; flex-direction: column; align-items: center;
    }
    .vedu-hero-badge {
      font-size: 11px; font-weight: 600; letter-spacing: 1.2px; text-transform: uppercase;
      color: #c4b5fd; background: rgba(139, 92, 246, 0.14);
      border: 1px solid rgba(167, 139, 250, 0.32);
      padding: 4px 12px; border-radius: 999px; margin-bottom: 12px;
    }
    .vedu-hero-title {
      font-size: 28px; font-weight: 700; margin: 0 0 6px 0; text-align: center;
      letter-spacing: -0.3px;
      background: linear-gradient(95deg, #9bb8ff 0%, #c9a0ff 52%, #e6bcf5 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .vedu-hero-sub { font-size: 14px; color: #9ea4b8; margin: 0 0 22px 0; text-align: center; }
    .vedu-cards-grid {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; width: 100%;
    }
    .vedu-glow-card {
      text-align: left; position: relative; overflow: hidden;
      background: linear-gradient(155deg, rgba(30, 33, 52, 0.96), rgba(18, 20, 32, 0.99));
      border: 1px solid rgba(167, 139, 250, 0.34);
      border-radius: 18px; padding: 15px; color: #eceef2; cursor: pointer;
      box-shadow: 0 8px 26px rgba(124, 58, 237, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.1);
      transition: transform 0.15s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .vedu-glow-card:active {
      transform: scale(0.97);
      border-color: rgba(196, 181, 253, 0.9);
      box-shadow: 0 8px 30px rgba(139, 92, 246, 0.35);
    }
    .vedu-card-icon {
      width: 32px; height: 32px; border-radius: 10px; display: inline-flex;
      align-items: center; justify-content: center; font-size: 16px; margin-bottom: 10px;
      background: linear-gradient(135deg, rgba(139, 92, 246, 0.28), rgba(99, 102, 241, 0.18));
      border: 1px solid rgba(167, 139, 250, 0.38);
    }
    .vedu-card-title { font-size: 14px; font-weight: 600; color: #f4f6fb; margin: 0 0 4px 0; }
    .vedu-card-desc { font-size: 12px; line-height: 1.38; color: #9aa0b6; margin: 0; }

    /* 5. Sidebar [S] Profile Popup & Classic Styling */
    .vedu-s-styled {
      background: linear-gradient(135deg, #6d28d9, #4f46e5) !important;
      color: #ffffff !important;
      border: 1px solid rgba(196, 181, 253, 0.6) !important;
      box-shadow: 0 4px 16px rgba(124, 58, 237, 0.45) !important;
      font-weight: 700 !important;
      cursor: pointer !important;
    }
    #vedu-s-popup {
      position: fixed; bottom: 76px; left: 16px; width: 250px; z-index: 100960;
      background: #1a1d2e; border: 1px solid rgba(167, 139, 250, 0.45);
      border-radius: 16px; padding: 14px; color: #f1f3f9;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.8); font-size: 13px;
    }
    #vedu-s-popup button {
      width: 100%; margin-top: 8px; padding: 9px 12px; border-radius: 10px;
      border: 1px solid rgba(167, 139, 250, 0.3); background: rgba(139, 92, 246, 0.22);
      color: #fff; cursor: pointer; font-weight: 600; text-align: left;
    }
    .vedu-mic-active {
      box-shadow: 0 0 0 3px rgba(167, 139, 250, 0.85) !important;
      background: rgba(139, 92, 246, 0.42) !important;
      border-radius: 50% !important;
    }

    .vedu-premium-panel{width:min(640px,calc(100vw - 22px))!important;max-height:90dvh!important;overflow:auto!important;padding:20px!important;background:radial-gradient(ellipse at 12% 0%,rgba(153,123,244,.2),transparent 42%),linear-gradient(155deg,#22243a,#151722 76%)!important;border:1px solid rgba(187,167,255,.38)!important;border-radius:26px!important;box-shadow:0 28px 90px #000a,0 0 42px rgba(133,104,224,.18)!important}
    .vedu-premium-head{position:sticky;top:-20px;z-index:3;padding:5px 0 15px!important;background:linear-gradient(180deg,#22243a 82%,transparent)!important}
    .vedu-settings-intro{display:flex;align-items:center;gap:13px;padding:15px;margin:2px 0 14px;border-radius:18px;background:linear-gradient(110deg,rgba(144,115,230,.22),rgba(88,123,195,.1));border:1px solid rgba(186,166,255,.25)}
    .vedu-settings-orb{width:44px;height:44px;display:grid;place-items:center;border-radius:15px;font-size:23px;background:linear-gradient(145deg,#8e72db,#526fae);box-shadow:0 0 23px rgba(153,126,238,.35)}
    .vedu-settings-intro b,.vedu-settings-intro small{display:block}.vedu-settings-intro b{font-size:15px;color:#f2efff}.vedu-settings-intro small{font-size:12px;color:#aeb2c8;margin-top:4px}
    .vedu-setting-group{padding:14px 0!important;margin:0!important;border-bottom:1px solid rgba(255,255,255,.08)!important}
    .vedu-setting-title{font-size:14px!important;font-weight:750!important;color:#ded3ff!important}
    .vedu-setting-caption{font-size:11.5px;color:#9ea3b8;line-height:1.5;margin:5px 0 10px}
    .vedu-setting-options{display:flex;flex-wrap:wrap;gap:8px!important;margin-top:10px}
    .vedu-setting-option{min-height:40px;padding:9px 13px!important;border-radius:13px!important;background:linear-gradient(145deg,#31334b,#1f2131)!important;border:1px solid rgba(173,164,213,.22)!important;color:#e5e5f0!important;font-size:13px!important;font-weight:600;box-shadow:inset 0 1px #ffffff0d;transition:all .18s}
    .vedu-setting-option[aria-pressed=true]{background:linear-gradient(125deg,rgba(135,104,220,.46),rgba(77,112,177,.3))!important;border-color:#c9b5ff!important;box-shadow:0 0 0 2px #997dee1a,0 0 19px #896ae133!important;color:white!important}
    .vedu-setting-switch{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;color:#e4e5ef!important;border-bottom:1px solid #ffffff0b;font-size:13px}
    .vedu-setting-switch span,.vedu-setting-switch b,.vedu-setting-switch small{display:block}.vedu-setting-switch b{font-size:13px}.vedu-setting-switch small{color:#999fb5;font-size:11px;margin-top:3px}
    .vedu-setting-switch input{appearance:none;width:43px;height:25px;flex:0 0 43px;border-radius:20px;background:#414356;border:1px solid #62647a;position:relative;cursor:pointer}
    .vedu-setting-switch input:before{content:"";position:absolute;width:17px;height:17px;left:3px;top:3px;border-radius:50%;background:#eee;transition:.2s}
    .vedu-setting-switch input:checked{background:linear-gradient(100deg,#9275df,#6e9de0);border-color:#b5a0f4}.vedu-setting-switch input:checked:before{transform:translateX(18px)}
    .vedu-memory-save{margin-top:10px!important;background:linear-gradient(110deg,#8064cf,#527fc0)!important}
    .vedu-reset-group{border:0!important}.vedu-reset-group button{width:100%;background:#9678dc14!important}
    body.vedu-hide-suggestions .vedu-cards-grid{display:none!important}
    body.vedu-bubble-classic .msg.user{border-radius:18px 18px 5px 18px!important;background:linear-gradient(135deg,#6e679645,#435b8f33)!important;border:1px solid #aea1e22b!important}
    body.vedu-light .vedu-settings-intro{background:linear-gradient(110deg,#eee8ff,#eaf2ff)!important}body.vedu-light .vedu-settings-intro b,body.vedu-light .vedu-setting-switch{color:#29263b!important}body.vedu-light .vedu-setting-caption,body.vedu-light .vedu-setting-switch small{color:#6e6a80!important}body.vedu-light .vedu-setting-group{border-color:#e8e3f0!important}
    @media(max-width:650px){.vedu-premium-panel{width:calc(100vw - 16px)!important;max-height:91dvh!important;padding:16px!important;border-radius:23px 23px 14px 14px!important}.vedu-premium-head{top:-16px!important}.vedu-setting-group{padding:12px 0!important}}

    /* Final interaction fixes: palette propagation, clean switches, right-aligned header tools */
    .top .topname{flex:1 1 auto!important;min-width:0!important;margin-left:12px!important}
    .vedu-top-actions{margin-left:auto!important;display:flex!important;align-items:center!important;justify-content:flex-end!important;flex:0 0 auto!important}
    #vedu-header-tools{margin-left:auto!important;order:5!important;flex:0 0 auto!important}
    #vedu-header-more{width:42px!important;height:42px!important;min-width:42px!important;margin-left:8px!important;border-radius:15px!important}
    .vedu-setting-switch{min-height:54px!important;cursor:pointer!important}
    .vedu-setting-switch input[type="checkbox"]{appearance:none!important;-webkit-appearance:none!important;display:block!important;position:relative!important;box-sizing:border-box!important;width:48px!important;height:27px!important;min-width:48px!important;min-height:27px!important;max-width:48px!important;max-height:27px!important;padding:0!important;margin:0 2px 0 12px!important;border-radius:999px!important;border:1px solid #666a80!important;background:#42465a!important;accent-color:transparent!important;box-shadow:inset 0 1px 3px #0005!important;cursor:pointer!important;flex:0 0 48px!important;transition:background .2s,border-color .2s!important}
    .vedu-setting-switch input[type="checkbox"]::before{content:""!important;position:absolute!important;display:block!important;left:3px!important;top:3px!important;width:19px!important;height:19px!important;min-width:19px!important;min-height:19px!important;border-radius:50%!important;background:#f7f6ff!important;box-shadow:0 1px 4px #0006!important;transform:none!important;transition:transform .2s!important}
    .vedu-setting-switch input[type="checkbox"]:checked{background:linear-gradient(100deg,#8e72dc,#699ce0)!important;border-color:#b7a1ff!important;box-shadow:0 0 14px rgba(151,120,235,.3)!important}
    .vedu-setting-switch input[type="checkbox"]:checked::before{transform:translateX(21px)!important}
    :root{--vedu-accent:#a78bfa;--vedu-accent-soft:rgba(167,139,250,.16)}
    .vedu-setting-option[aria-pressed="true"]{background:linear-gradient(125deg,color-mix(in srgb,var(--vedu-accent) 38%,#242538),color-mix(in srgb,var(--vedu-accent) 18%,#1c2030))!important;border-color:var(--vedu-accent)!important;box-shadow:0 0 0 2px var(--vedu-accent-soft),0 0 20px var(--vedu-accent-soft)!important}
    .vedu-setting-title{color:var(--vedu-accent)!important}
    .vedu-premium-panel .vedu-memory-save{background:linear-gradient(110deg,var(--vedu-accent),color-mix(in srgb,var(--vedu-accent) 55%,#659ee8))!important;color:#171725!important}
    .top .vedu-top-settings,#vedu-header-more{border-color:color-mix(in srgb,var(--vedu-accent) 48%,transparent)!important}
    .top .vedu-top-settings{background:linear-gradient(145deg,var(--vedu-accent-soft),rgba(57,66,112,.16))!important}
    body.vedu-reduce-motion .vedu-setting-switch input,body.vedu-reduce-motion .vedu-setting-switch input::before{transition:none!important}

    /* Premium visual refresh: presentation only */
    :root{--v-line:rgba(180,163,255,.22)}
    body{background:radial-gradient(ellipse at 50% -18%,rgba(111,84,190,.16),transparent 48%),#14151c!important;color:#eef0f8}
    .top{background:rgba(20,21,32,.88)!important;border-bottom:1px solid var(--v-line)!important;box-shadow:0 8px 30px rgba(0,0,0,.16)}
    .top .menu{border:1px solid rgba(185,170,255,.16)!important;background:rgba(255,255,255,.035)!important;border-radius:13px!important}
    .top .topname{filter:drop-shadow(0 0 13px rgba(174,146,255,.25))}
    .vedu-top-actions{gap:10px!important}
    .vedu-top-settings,#vedu-header-more{width:42px!important;height:42px!important;min-width:42px;border-radius:15px!important;border:1px solid rgba(177,154,255,.28)!important;background:linear-gradient(145deg,rgba(132,102,218,.2),rgba(57,66,112,.16))!important;color:#e9e3ff!important;box-shadow:inset 0 1px rgba(255,255,255,.12),0 4px 18px rgba(100,75,180,.12)}
    #vedu-header-tools{margin-left:auto;position:relative;display:flex;align-items:center}
    #vedu-header-more{font-size:23px;line-height:1}
    #vedu-header-menu{background:rgba(27,29,44,.98)!important;border:1px solid var(--v-line)!important;border-radius:17px!important;box-shadow:0 18px 50px rgba(0,0,0,.55)!important;backdrop-filter:blur(18px)}
    #vedu-header-menu button{border-radius:11px!important;min-height:42px;color:#e8e7f2!important}
    #vedu-header-menu button:hover{background:rgba(165,140,255,.13)!important}
    .welcome{margin-top:7vh!important}
    .vedu-hero-badge{padding:7px 14px!important;letter-spacing:1.35px!important;background:linear-gradient(110deg,rgba(118,91,203,.2),rgba(82,112,190,.12))!important;border-color:rgba(190,170,255,.35)!important;box-shadow:0 0 24px rgba(133,103,222,.13),inset 0 1px rgba(255,255,255,.1)}
    .vedu-hero-title{font-size:clamp(29px,6vw,38px)!important;letter-spacing:-1.1px!important;text-shadow:0 0 28px rgba(165,139,250,.14)}
    .vedu-hero-sub{font-size:15px!important;color:#aeb2c5!important}
    .vedu-cards-grid{gap:14px!important}
    .vedu-glow-card{min-height:142px;padding:17px!important;border-radius:22px!important;background:linear-gradient(145deg,rgba(36,38,59,.94),rgba(20,22,35,.98))!important;border:1px solid rgba(174,153,255,.27)!important;box-shadow:0 9px 30px rgba(0,0,0,.18),0 0 22px rgba(124,92,220,.08),inset 0 1px rgba(255,255,255,.09)!important}
    .vedu-glow-card:before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 0 0,rgba(178,151,255,.13),transparent 58%);pointer-events:none}
    .vedu-glow-card:hover{transform:translateY(-2px);border-color:rgba(193,173,255,.55)!important;box-shadow:0 12px 34px rgba(0,0,0,.24),0 0 25px rgba(135,105,230,.16)!important}
    .vedu-card-icon{width:42px!important;height:42px!important;border-radius:14px!important;font-size:20px!important;margin-bottom:13px!important;background:linear-gradient(145deg,rgba(142,115,235,.34),rgba(75,111,190,.2))!important;border-color:rgba(190,173,255,.4)!important;box-shadow:0 5px 17px rgba(104,82,190,.17),inset 0 1px rgba(255,255,255,.16)}
    .vedu-card-title{font-size:15px!important}
    .vedu-card-desc{font-size:12.5px!important;line-height:1.5!important;color:#aeb3c8!important}
    .bottom{background:linear-gradient(transparent,rgba(20,21,28,.96) 24%)!important;padding-bottom:max(17px,env(safe-area-inset-bottom))!important}
    .inputbox{max-width:790px!important;min-height:64px!important;padding:8px 10px!important;border-radius:32px!important;background:linear-gradient(145deg,rgba(34,35,46,.98),rgba(25,26,35,.98))!important;border:1px solid rgba(183,169,230,.24)!important;box-shadow:0 8px 30px rgba(0,0,0,.28),0 0 24px rgba(127,99,210,.08),inset 0 1px rgba(255,255,255,.08)!important}
    .inputbox:focus-within{border-color:rgba(181,157,255,.58)!important;box-shadow:0 0 0 3px rgba(151,120,235,.09),0 8px 30px rgba(0,0,0,.3),0 0 26px rgba(127,99,210,.14)!important}
    .plus-btn,.voice-launch,#veduDictateBtn,#send,.stop-button{transition:transform .16s ease,background .2s ease,box-shadow .2s ease!important}
    .plus-btn,.voice-launch,#veduDictateBtn{width:42px!important;height:42px!important;color:#c9c3e0!important}
    .plus-btn:active,.voice-launch:active,#veduDictateBtn:active{transform:scale(.9);background:rgba(169,145,255,.18)!important}
    #send{width:44px!important;height:44px!important;min-width:44px!important;background:linear-gradient(145deg,#c6b5ff,#91baff)!important;color:#17172a!important;box-shadow:0 4px 18px rgba(146,127,245,.27)!important}
    #send:hover{box-shadow:0 0 22px rgba(157,143,255,.4)!important;filter:brightness(1.07)}
    .attach-menu{background:rgba(27,29,44,.98)!important;border:1px solid var(--v-line)!important;border-radius:20px!important;box-shadow:0 18px 48px rgba(0,0,0,.55)!important;backdrop-filter:blur(18px)}
    .attach-item{border-radius:14px!important}
    .attach-item:hover{background:rgba(159,132,245,.13)!important}
    .attach-icon{background:linear-gradient(145deg,rgba(134,108,220,.3),rgba(70,92,150,.22))!important;border:1px solid rgba(185,165,255,.2)}
    .vedu-premium-modal{backdrop-filter:blur(14px)!important;background:rgba(5,7,15,.72)!important}
    .vedu-premium-panel{background:linear-gradient(150deg,rgba(35,37,57,.99),rgba(21,23,35,.99) 72%)!important;border:1px solid rgba(183,163,255,.3)!important;border-radius:25px!important;box-shadow:0 25px 80px rgba(0,0,0,.62),0 0 35px rgba(125,96,220,.12)!important}
    .vedu-premium-close{background:rgba(255,255,255,.055)!important;border-color:rgba(183,169,230,.22)!important}
    .vedu-setting-group{border-color:rgba(255,255,255,.075)!important}
    .vedu-setting-title{color:#d9ccff!important}
    .vedu-setting-option{border-radius:13px!important;background:linear-gradient(145deg,rgba(44,46,67,.88),rgba(31,33,49,.92))!important;border-color:rgba(174,162,216,.18)!important;transition:transform .16s,border-color .2s,box-shadow .2s}
    .vedu-setting-option:active{transform:scale(.97)}
    .vedu-setting-option[aria-pressed=true]{background:linear-gradient(135deg,rgba(125,96,210,.38),rgba(79,105,175,.23))!important;border-color:rgba(193,173,255,.72)!important;box-shadow:0 0 18px rgba(140,112,225,.16),inset 0 1px rgba(255,255,255,.1)}
    #vedu-memory-editor{border-color:rgba(175,159,222,.24)!important;background:rgba(16,18,29,.72)!important;outline:none}
    #vedu-memory-editor:focus{border-color:rgba(182,158,255,.65)!important;box-shadow:0 0 0 3px rgba(151,120,235,.1)}
    .sidebar{background:linear-gradient(180deg,#202235,#171923)!important;border-right:1px solid rgba(177,158,235,.17)!important}
    .vedu-side-head .logo{background:linear-gradient(95deg,#9bb8ff,#c9a0ff 58%,#f0abfc);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
    .sidebar .new,.vedu-side-link{border-radius:14px!important;transition:background .18s,border-color .18s,transform .16s}
    .sidebar .new{background:linear-gradient(120deg,rgba(133,105,215,.2),rgba(65,87,143,.12))!important;border-color:rgba(178,158,240,.25)!important}
    .vedu-side-link:hover,.vedu-side-link:active{background:rgba(157,131,236,.13)!important}
    .vedu-side-ico{color:#c9c1e6!important}
    .vedu-side-ico svg{filter:drop-shadow(0 0 4px rgba(166,140,255,.18))}
    .history-item{border-radius:13px!important;background:rgba(255,255,255,.035)!important;border-color:rgba(178,165,220,.12)!important}
    .history-item:hover{background:rgba(146,119,226,.13)!important;border-color:rgba(180,157,255,.42)!important}
    .vedu-side-chat{background:linear-gradient(120deg,#8066cf,#557fc9)!important;box-shadow:0 5px 18px rgba(112,91,198,.22)}
    .vedu-side-account{border-color:rgba(196,177,255,.55)!important;box-shadow:0 0 17px rgba(137,108,225,.24)}
    .vedu-plugins-card,.side-modal-card,#vedu-tool-card{background:linear-gradient(150deg,#25273a,#191b29)!important;border:1px solid var(--v-line)!important;border-radius:22px!important;box-shadow:0 20px 60px rgba(0,0,0,.55)!important}
    .msg.user{box-shadow:0 5px 18px rgba(100,78,175,.09)}
    .message-actions button{border-radius:11px!important;transition:.16s}
    .message-actions button:hover{background:rgba(153,128,230,.13)!important}
    .voice-screen{background:radial-gradient(ellipse at 50% 42%,rgba(106,82,176,.24),transparent 44%),#151621!important}
    .voice-orb{box-shadow:0 0 0 12px rgba(121,97,185,.14),0 0 42px rgba(142,111,231,.34)!important}
    .voice-controls button{border:1px solid rgba(184,165,245,.2)!important;background:rgba(255,255,255,.07)!important}
    body.vedu-light{background:#f4f3f9!important}
    body.vedu-light .top{background:rgba(250,249,255,.94)!important}
    body.vedu-light .inputbox{background:rgba(255,255,255,.96)!important;border-color:#d8d1e8!important}
    body.vedu-light .vedu-premium-panel{background:linear-gradient(150deg,#fff,#f3f1fa)!important}
    body.vedu-light .vedu-glow-card{background:linear-gradient(145deg,#fff,#f2effb)!important;border-color:#d9d0f0!important}
    body.vedu-light .vedu-card-title{color:#28243a!important}
    body.vedu-light .vedu-card-desc{color:#66647a!important}
    @media(max-width:650px){.welcome{margin-top:6vh!important}.vedu-cards-grid{gap:11px!important}.vedu-glow-card{min-height:132px;padding:14px!important;border-radius:19px!important}.vedu-card-icon{width:39px!important;height:39px!important}.inputbox{min-height:60px!important}.vedu-top-settings,#vedu-header-more{width:40px!important;height:40px!important;min-width:40px}.vedu-premium-panel{border-radius:23px 23px 16px 16px!important}}
    @media(prefers-reduced-motion:reduce){.vedu-glow-card,.vedu-setting-option,.plus-btn,#send{transition:none!important}}
  `;
  document.head.appendChild(style);

  function escHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderVeduMarkdown(raw) {
    const codeBlocks = [];
    let text = String(raw || '').replace(/\r\n/g, '\n');
    text = text.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, function (_, lang, code) {
      const idx = codeBlocks.length;
      codeBlocks.push(
        '<div class="vedu-code-wrap"><div class="vedu-code-head"><span>' +
        escHtml((lang || 'code').toUpperCase()) +
        '</span><button type="button" class="vedu-copy-btn">Copy</button></div><pre><code>' +
        escHtml(code.replace(/\n$/, '')) + '</code></pre></div>'
      );
      return '\n@@VEDU_CODE_' + idx + '@@\n';
    });
    text = escHtml(text)
      .replace(/`([^`\n]+)`/g, '<code class="vedu-inline">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    const lines = text.split('\n');
    const out = [];
    function cells(row) {
      return row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (cell) { return cell.trim(); });
    }
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const next = lines[i + 1] || '';
      if (line.indexOf('|') !== -1 && /^\s*\|?\s*:?-{3,}/.test(next) && next.indexOf('|') !== -1) {
        const headers = cells(line);
        i++;
        let table = '<table><thead><tr>' + headers.map(function (cell) { return '<th>' + cell + '</th>'; }).join('') + '</tr></thead><tbody>';
        while (i + 1 < lines.length && lines[i + 1].indexOf('|') !== -1 && lines[i + 1].trim()) {
          i++;
          const row = cells(lines[i]);
          table += '<tr>' + headers.map(function (_, col) { return '<td>' + (row[col] || '') + '</td>'; }).join('') + '</tr>';
        }
        out.push(table + '</tbody></table>');
        continue;
      }
      const m = line.trim().match(/^@@VEDU_CODE_(\d+)@@$/);
      if (m) out.push(codeBlocks[Number(m[1])]);
      else if (/^###\s+/.test(line)) out.push('<h3>' + line.replace(/^###\s+/, '') + '</h3>');
      else if (/^##\s+/.test(line)) out.push('<h2>' + line.replace(/^##\s+/, '') + '</h2>');
      else if (/^#\s+/.test(line)) out.push('<h1>' + line.replace(/^#\s+/, '') + '</h1>');
      else if (/^[-*•]\s+/.test(line)) out.push('<p>• ' + line.replace(/^[-*•]\s+/, '') + '</p>');
      else out.push(line.trim() ? '<p>' + line + '</p>' : '');
    }
    return out.join('');
  }

  let activeRec = null;
  function toggleVoiceInput(micBtn) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Voice typing ke liye Google Chrome use karein.');
      return;
    }
    if (activeRec) {
      activeRec.stop();
      activeRec = null;
      if (micBtn) micBtn.classList.remove('vedu-mic-active');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'hi-IN';
    rec.interimResults = true;
    activeRec = rec;
    if (micBtn) micBtn.classList.add('vedu-mic-active');
    const inputEl = document.getElementById('input') || document.querySelector('textarea, input[type="text"]');
    rec.onresult = function (ev) {
      let txt = '';
      for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
      if (inputEl) {
        inputEl.value = txt;
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };
    rec.onend = function () {
      activeRec = null;
      if (micBtn) micBtn.classList.remove('vedu-mic-active');
    };
    rec.onerror = function (err) {
      activeRec = null;
      if (micBtn) micBtn.classList.remove('vedu-mic-active');
      alert('Address bar ke lock icon se Microphone Allow karein (' + err.error + ')');
    };
    rec.start();
  }

  function openProfilePopup() {
    const existing = document.getElementById('vedu-s-popup');
    if (existing) { existing.remove(); return; }
    const pop = document.createElement('div');
    pop.id = 'vedu-s-popup';
    pop.innerHTML =
      '<div style="font-weight:700;color:#c9a0ff;font-size:15px;">Shreyansh Soni</div>' +
      '<div style="font-size:11px;color:#9ea4b8;margin-top:2px;">Owner • VEDU AI</div>' +
      '<button type="button" id="vedu-s-new">✨ Start New Chat</button>' +
      '<button type="button" id="vedu-s-out" style="background:rgba(239,68,68,0.22);border-color:rgba(239,68,68,0.45);">🚪 Sign Out</button>';
    document.body.appendChild(pop);
    document.getElementById('vedu-s-new').onclick = function () {
      pop.remove();
      const newBtn = Array.from(document.querySelectorAll('button, div, a')).find(function (b) {
        return /new chat/i.test(b.textContent || '');
      });
      if (newBtn) newBtn.click(); else location.reload();
    };
    document.getElementById('vedu-s-out').onclick = function () {
      localStorage.clear();
      sessionStorage.clear();
      if (window.firebase && firebase.auth) { firebase.auth().signOut(); }
      location.reload();
    };
  }

  window.veduOpenProfilePopup = openProfilePopup;

  document.addEventListener('click', function (e) {
    const sPop = document.getElementById('vedu-s-popup');
    if (sPop && !e.target.closest('#vedu-s-popup') && (e.target.textContent || '').trim() !== 'S') {
      sPop.remove();
    }

    const copyBtn = e.target.closest('.vedu-copy-btn');
    if (copyBtn) {
      const pre = copyBtn.closest('.vedu-code-wrap') && copyBtn.closest('.vedu-code-wrap').querySelector('pre');
      if (pre) {
        navigator.clipboard.writeText(pre.innerText).then(function () {
          copyBtn.textContent = 'Copied!';
          setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1500);
        });
      }
      return;
    }

    const card = e.target.closest('.vedu-glow-card');
    if (card) {
      const inputEl = document.getElementById('input') || document.querySelector('textarea, input[type="text"]');
      const sendBtn = document.getElementById('send');
      if (!inputEl) return;
      inputEl.value = card.getAttribute('data-prompt') || '';
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      inputEl.focus();
      if (card.getAttribute('data-send') === '1' && sendBtn) {
        setTimeout(function () { sendBtn.click(); }, 80);
      }
      return;
    }

    const sButton = e.target.closest('.vedu-side-account');
    if (sButton) {
      e.preventDefault();
      e.stopPropagation();
      openProfilePopup();
      return;
    }

  }, true);

  function updateUI() {
    document.querySelectorAll('button, div, span').forEach(function (el) {
      if (el.children.length === 0 && (el.textContent || '').trim() === 'S') {
        const r = el.getBoundingClientRect();
        if (r.width > 18 && r.width < 75 && r.top > window.innerHeight - 140) {
          el.classList.add('vedu-s-styled');
        }
      }
    });

    document.querySelectorAll('.msg.bot').forEach(function (el) {
      if (el.querySelector('textarea, input')) return;
      const raw = el.dataset.veduRaw || el.innerText;
      if (!raw || !raw.trim() || el.dataset.veduLastRendered === raw) return;
      el.dataset.veduRaw = raw;
      el.dataset.veduLastRendered = raw;
      el.classList.add('vedu-md');
      el.innerHTML = renderVeduMarkdown(raw);
    });

    const welcomeBox = document.querySelector('.welcome');
    const hasMessages = document.querySelectorAll('.msg').length > 0;
    if (welcomeBox) {
      if (hasMessages) {
        welcomeBox.style.display = 'none';
      } else {
        welcomeBox.style.display = 'block';
        if (!document.getElementById('vedu-home-stage')) {
          const stage = document.createElement('div');
          stage.id = 'vedu-home-stage';
          stage.innerHTML =
            '<div class="vedu-hero-badge">✦ VEDU AI • Designer Edition</div>' +
            '<h1 class="vedu-hero-title">Hello, Shreyansh</h1>' +
            '<p class="vedu-hero-sub">Where should we start?</p>' +
            '<div class="vedu-cards-grid">' +
              '<button type="button" class="vedu-glow-card" data-prompt="Create a realistic, high-detail image of " data-send="0"><div class="vedu-card-icon">🎨</div><div class="vedu-card-title">Create image</div><p class="vedu-card-desc">Generate a cinematic photo or poster</p></button>' +
              '<button type="button" class="vedu-glow-card" data-prompt="Help me write something impactful. Ask me what I need and my preferred tone." data-send="1"><div class="vedu-card-icon">✍️</div><div class="vedu-card-title">Help me write</div><p class="vedu-card-desc">Draft an email, caption, or message</p></button>' +
              '<button type="button" class="vedu-glow-card" data-prompt="Let us brainstorm fresh ideas. Ask me what project I am working on." data-send="1"><div class="vedu-card-icon">💡</div><div class="vedu-card-title">Brainstorm ideas</div><p class="vedu-card-desc">Get fresh concepts for any project</p></button>' +
              '<button type="button" class="vedu-glow-card" data-prompt="Explain a complex topic in simple steps. Ask me which topic I want to learn." data-send="1"><div class="vedu-card-icon">🧠</div><div class="vedu-card-title">Explain simply</div><p class="vedu-card-desc">Break down any tough topic step-by-step</p></button>' +
            '</div>';
          welcomeBox.appendChild(stage);
        }
      }
    }
  }


  /* VEDU_PREMIUM_PHASE6: responsive polish, real settings panel and account dashboard */
  (function premiumPhase6(){
    const css = document.createElement('style');
    css.id = 'vedu-premium-phase6-style';
    css.textContent = [
      ":root{--vedu-accent:#a78bfa;--vedu-accent-soft:rgba(167,139,250,.16);--vedu-font-scale:1}",
      "body{font-size:calc(16px * var(--vedu-font-scale))}",
      ".msg.bot{line-height:1.78!important;letter-spacing:.005em}",
      ".vedu-md h1,.vedu-md h2,.vedu-md h3{line-height:1.3;letter-spacing:-.02em}",
      ".vedu-md h1{font-size:1.5em}.vedu-md h2{font-size:1.28em}.vedu-md h3{font-size:1.1em}",
      ".vedu-md table{width:100%;border-collapse:collapse;display:block;overflow-x:auto;margin:12px 0;border:1px solid #414154;border-radius:10px}",
      ".vedu-md th,.vedu-md td{padding:9px 11px;border-bottom:1px solid #414154;text-align:left;white-space:normal;min-width:90px}",
      ".vedu-md th{background:var(--vedu-accent-soft);color:#e9ddff}.vedu-md tr:last-child td{border-bottom:0}",
      ".top{gap:12px}.vedu-top-actions{margin-left:auto;display:flex;align-items:center;gap:8px}",
      ".vedu-top-settings{width:38px;height:38px;border-radius:12px;border:1px solid rgba(167,139,250,.25);background:rgba(167,139,250,.09);color:#e9ddff;font-size:18px;cursor:pointer}",
      ".vedu-top-settings:active{transform:scale(.95)}",
      ".vedu-premium-modal{position:fixed;inset:0;z-index:101100;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(5,7,14,.72);backdrop-filter:blur(10px)}",
      ".vedu-premium-modal.open{display:flex}",
      ".vedu-premium-panel{width:min(520px,100%);max-height:min(82dvh,760px);overflow:auto;background:linear-gradient(155deg,#202235,#171923 72%);border:1px solid rgba(167,139,250,.32);border-radius:22px;padding:18px;color:#f2f3f8;box-shadow:0 24px 70px #0009}",
      ".vedu-premium-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.vedu-premium-head h2{font-size:19px;margin:0}",
      ".vedu-premium-close{width:34px;height:34px;border:1px solid #48485b;border-radius:50%;background:#292b3b;color:#eee;font-size:20px;cursor:pointer}",
      ".vedu-setting-group{padding:13px 0;border-top:1px solid rgba(255,255,255,.08)}.vedu-setting-title{font-size:13px;font-weight:700;color:#d8c9ff;margin-bottom:9px}",
      ".vedu-setting-options{display:flex;flex-wrap:wrap;gap:8px}.vedu-setting-option{min-height:38px;padding:8px 12px;border-radius:11px;border:1px solid #45465a;background:#252738;color:#e8e9f1;font-size:13px;cursor:pointer}",
      ".vedu-setting-option[aria-pressed=true]{border-color:#b69bff;background:rgba(139,92,246,.22);color:#fff}",
      ".vedu-setting-switch{display:flex;align-items:center;justify-content:space-between;gap:14px;color:#e7e8ef;font-size:13px;padding:8px 0}.vedu-setting-switch input{width:19px;height:19px;accent-color:#9b7bea}",
      ".vedu-premium-foot{font-size:11px;color:#85899b;line-height:1.5;margin-top:12px}",
      ".vedu-account-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:12px}.vedu-account-stat{background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.08);border-radius:11px;padding:9px 6px;text-align:center}.vedu-account-stat b{display:block;font-size:17px;color:#e6d8ff}.vedu-account-stat span{font-size:10px;color:#a8aabd}",
      "body.vedu-compact .messages{padding-top:12px}body.vedu-compact .msg{margin-top:4px;margin-bottom:4px;padding-top:8px;padding-bottom:8px}",
      "body.vedu-reduce-motion *,body.vedu-reduce-motion *:before,body.vedu-reduce-motion *:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}",
      "body.vedu-light .vedu-premium-panel{background:#fff;color:#20212a;border-color:#ddd}body.vedu-light .vedu-setting-option{background:#f4f3f8;color:#222;border-color:#ddd}body.vedu-light .vedu-setting-switch{color:#222}body.vedu-light .vedu-premium-close{background:#f1f1f5;color:#222;border-color:#ddd}",
      "@media(max-width:650px){.vedu-premium-modal{padding:10px;align-items:flex-end}.vedu-premium-panel{max-height:88dvh;border-radius:20px 20px 14px 14px;padding:16px}.vedu-top-settings{width:36px;height:36px}.msg.bot{font-size:calc(15.5px * var(--vedu-font-scale))}}"
    ].join('');
    document.head.appendChild(css);

    function getPrefs(){try{return Object.assign({theme:localStorage.getItem('veduTheme')||'dark',accent:'violet',font:'normal',compact:false,reducedMotion:false,bubble:'soft',showSuggestions:true},JSON.parse(localStorage.getItem('veduPremiumPrefs')||'{}'))}catch(e){return {theme:'dark',accent:'violet',font:'normal',compact:false,reducedMotion:false,bubble:'soft',showSuggestions:true}}}
    function applyPrefs(){const p=getPrefs();const systemLight=p.theme==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches;document.body.classList.toggle('vedu-light',p.theme==='light'||systemLight);document.body.classList.toggle('vedu-compact',!!p.compact);document.body.classList.toggle('vedu-reduce-motion',!!p.reducedMotion);document.body.classList.toggle('vedu-hide-suggestions',p.showSuggestions===false);document.body.classList.toggle('vedu-bubble-classic',p.bubble==='classic');const scales={small:'.92',normal:'1',large:'1.12'};document.documentElement.style.setProperty('--vedu-font-scale',scales[p.font]||'1');const accents={violet:['#a78bfa','rgba(167,139,250,.16)'],blue:['#8ab4f8','rgba(138,180,248,.16)'],mint:['#79d8bd','rgba(121,216,189,.15)'],rose:['#f0a6c5','rgba(240,166,197,.15)'],amber:['#e9c27d','rgba(233,194,125,.15)']};const v=accents[p.accent]||accents.violet;document.documentElement.style.setProperty('--vedu-accent',v[0]);document.documentElement.style.setProperty('--vedu-accent-soft',v[1]);let accentStyle=document.getElementById('vedu-live-accent-style');if(!accentStyle){accentStyle=document.createElement('style');accentStyle.id='vedu-live-accent-style';document.head.appendChild(accentStyle)}accentStyle.textContent=`
      .vedu-hero-badge{color:var(--vedu-accent)!important;background:var(--vedu-accent-soft)!important;border-color:var(--vedu-accent)!important;box-shadow:0 0 22px var(--vedu-accent-soft)!important}
      .vedu-glow-card{border-color:color-mix(in srgb,var(--vedu-accent) 48%,transparent)!important;box-shadow:0 8px 26px color-mix(in srgb,var(--vedu-accent) 14%,transparent),inset 0 1px rgba(255,255,255,.1)!important}
      .vedu-glow-card:before{background:radial-gradient(circle at 0 0,var(--vedu-accent-soft),transparent 60%)!important}
      .vedu-glow-card:active,.vedu-glow-card:hover{border-color:var(--vedu-accent)!important;box-shadow:0 0 25px var(--vedu-accent-soft)!important}
      .vedu-card-icon,.attach-icon{background:linear-gradient(135deg,var(--vedu-accent-soft),color-mix(in srgb,var(--vedu-accent) 10%,transparent))!important;border-color:color-mix(in srgb,var(--vedu-accent) 55%,transparent)!important;box-shadow:0 0 15px var(--vedu-accent-soft)!important}
      .inputbox:focus-within{border-color:var(--vedu-accent)!important;box-shadow:0 0 0 3px var(--vedu-accent-soft),0 8px 30px rgba(0,0,0,.3)!important}
      #send{background:linear-gradient(145deg,color-mix(in srgb,var(--vedu-accent) 78%,white),var(--vedu-accent))!important;box-shadow:0 4px 20px var(--vedu-accent-soft)!important}
      .plus-btn:active,.voice-launch:active,#veduDictateBtn:active,.attach-item:hover{background:var(--vedu-accent-soft)!important}
      .top .topname{filter:drop-shadow(0 0 13px var(--vedu-accent-soft))!important}
      .top .vedu-top-settings,#vedu-header-more{border-color:color-mix(in srgb,var(--vedu-accent) 55%,transparent)!important;background:linear-gradient(145deg,var(--vedu-accent-soft),rgba(57,66,112,.12))!important}
      .vedu-premium-panel{border-color:color-mix(in srgb,var(--vedu-accent) 52%,transparent)!important;box-shadow:0 25px 80px rgba(0,0,0,.62),0 0 35px var(--vedu-accent-soft)!important}
      .vedu-settings-orb{background:linear-gradient(145deg,var(--vedu-accent),color-mix(in srgb,var(--vedu-accent) 48%,#526fae))!important;box-shadow:0 0 23px var(--vedu-accent-soft)!important}
      .vedu-setting-title,.vedu-md h1,.vedu-md h2,.vedu-md h3{color:var(--vedu-accent)!important}
      .vedu-md code.vedu-inline,.vedu-code-wrap{border-color:color-mix(in srgb,var(--vedu-accent) 45%,transparent)!important;background:var(--vedu-accent-soft)!important}
      .vedu-copy-btn{background:var(--vedu-accent-soft)!important;color:var(--vedu-accent)!important}
      .vedu-mic-active{box-shadow:0 0 0 3px var(--vedu-accent)!important;background:var(--vedu-accent-soft)!important}
      .msg.user{border-color:color-mix(in srgb,var(--vedu-accent) 42%,transparent)!important}
      .attach-menu,#vedu-header-menu{border-color:color-mix(in srgb,var(--vedu-accent) 45%,transparent)!important}
      .vedu-setting-option[aria-pressed=true]{border-color:var(--vedu-accent)!important;background:linear-gradient(125deg,color-mix(in srgb,var(--vedu-accent) 38%,#242538),color-mix(in srgb,var(--vedu-accent) 18%,#1c2030))!important;box-shadow:0 0 0 2px var(--vedu-accent-soft),0 0 20px var(--vedu-accent-soft)!important}
    `}
    function savePrefs(p){localStorage.setItem('veduPremiumPrefs',JSON.stringify(p));if(p.theme==='dark'||p.theme==='light')localStorage.setItem('veduTheme',p.theme);else localStorage.removeItem('veduTheme');applyPrefs();renderSettings()}
    function addModal(){
      if(document.getElementById('vedu-premium-modal'))return;
      const m=document.createElement('div');m.id='vedu-premium-modal';m.className='vedu-premium-modal';
      m.innerHTML='<section class="vedu-premium-panel" role="dialog" aria-modal="true" aria-labelledby="vedu-premium-title"><div class="vedu-premium-head"><h2 id="vedu-premium-title">VEDU Settings</h2><button class="vedu-premium-close" type="button" aria-label="Close">×</button></div><div id="vedu-premium-content"></div><div class="vedu-premium-foot">Preferences stay on this browser. <span id="vedu-cloud-status">Sign in to enable cloud sync</span>. Cloud chat sync needs Firestore enabled and the VEDU rules published.</div></section>';
      m.addEventListener('click',e=>{if(e.target===m||e.target.closest('.vedu-premium-close'))m.classList.remove('open')});
      document.addEventListener('keydown',e=>{if(e.key==='Escape')m.classList.remove('open')});
      document.body.appendChild(m);
    }
    function renderSettings(){
      const p=getPrefs(),host=document.getElementById('vedu-premium-content');if(!host)return;
      const choices=(key,values,current)=>values.map(v=>'<button type="button" class="vedu-setting-option" data-pref="'+key+'" data-value="'+v[0]+'" aria-pressed="'+(current===v[0])+'">'+v[1]+'</button>').join('');
      host.innerHTML='<div class="vedu-settings-intro"><span class="vedu-settings-orb">✦</span><div><b>Make VEDU yours</b><small>Personalize your workspace and chat experience.</small></div></div>'+
      '<div class="vedu-setting-group"><div class="vedu-setting-title">✧ Appearance</div><div class="vedu-setting-caption">Choose your display mode</div><div class="vedu-setting-options">'+choices('theme',[['dark','Dark'],['light','Light'],['system','System']],p.theme)+'</div></div>'+
      '<div class="vedu-setting-group"><div class="vedu-setting-title">◈ Accent palette</div><div class="vedu-setting-caption">Five colour themes for the app</div><div class="vedu-setting-options">'+choices('accent',[['violet','Violet'],['blue','Ocean'],['mint','Mint'],['rose','Rose'],['amber','Amber']],p.accent)+'</div></div>'+
      '<div class="vedu-setting-group"><div class="vedu-setting-title">Aa Typography</div><div class="vedu-setting-caption">Adjust message readability</div><div class="vedu-setting-options">'+choices('font',[['small','Compact'],['normal','Default'],['large','Larger']],p.font)+'</div></div>'+
      '<div class="vedu-setting-group"><div class="vedu-setting-title">▤ Chat experience</div><label class="vedu-setting-switch"><span><b>Compact chat spacing</b><small>Fit more messages on screen</small></span><input type="checkbox" data-toggle="compact" '+(p.compact?'checked':'')+'></label><label class="vedu-setting-switch"><span><b>Home suggestions</b><small>Show quick-start prompt cards</small></span><input type="checkbox" data-toggle="showSuggestions" '+(p.showSuggestions!==false?'checked':'')+'></label><div class="vedu-setting-caption" style="margin-top:12px">Message bubble style</div><div class="vedu-setting-options">'+choices('bubble',[['soft','Soft'],['classic','Classic']],p.bubble||'soft')+'</div></div>'+
      '<div class="vedu-setting-group"><div class="vedu-setting-title">◌ Accessibility</div><label class="vedu-setting-switch"><span><b>Reduce animations</b><small>Use fewer motion effects</small></span><input type="checkbox" data-toggle="reducedMotion" '+(p.reducedMotion?'checked':'')+'></label></div>'+
      '<div class="vedu-setting-group"><div class="vedu-setting-title">✦ VEDU Memory</div><div class="vedu-setting-caption">Save facts VEDU should remember. Never save passwords or sensitive secrets.</div><textarea id="vedu-memory-editor" maxlength="5000" rows="4" placeholder="What should VEDU remember?" style="width:100%;box-sizing:border-box;background:#151725;color:#f2f3f8;border:1px solid #45465a;border-radius:14px;padding:13px;font:14px/1.5 inherit;resize:vertical"></textarea><button type="button" class="vedu-setting-option vedu-memory-save" id="vedu-memory-save">Save memory</button></div>'+
      '<div class="vedu-setting-group vedu-reset-group"><button type="button" class="vedu-setting-option" data-reset="1">↺ Reset appearance preferences</button></div>';
      const editor=host.querySelector('#vedu-memory-editor');if(editor)editor.value=localStorage.getItem('veduMemory')||'';
      const save=host.querySelector('#vedu-memory-save');if(save)save.addEventListener('click',async()=>{const value=editor?editor.value:'';if(window.veduCloudSaveMemory)await window.veduCloudSaveMemory(value);else{localStorage.setItem('veduMemory',value);localStorage.setItem('veduMemoryUpdatedAt',String(Date.now()))}save.textContent='Saved ✓';setTimeout(()=>save.textContent='Save memory',1400)});
      host.querySelectorAll('[data-pref]').forEach(btn=>btn.addEventListener('click',()=>{const q=getPrefs();q[btn.dataset.pref]=btn.dataset.value;savePrefs(q)}));
      host.querySelectorAll('[data-toggle]').forEach(el=>el.addEventListener('change',()=>{const q=getPrefs();q[el.dataset.toggle]=el.checked;savePrefs(q)}));
      const reset=host.querySelector('[data-reset]');if(reset)reset.addEventListener('click',()=>{localStorage.removeItem('veduPremiumPrefs');localStorage.removeItem('veduTheme');applyPrefs();renderSettings()});
    }
    function openSettings(){addModal();renderSettings();document.getElementById('vedu-premium-modal').classList.add('open')}
    window.veduOpenPremiumSettings=openSettings;
    applyPrefs();

    const top=document.querySelector('.top');
    if(top&&!document.getElementById('vedu-top-actions')){
      const actions=document.createElement('div');actions.className='vedu-top-actions';actions.id='vedu-top-actions';
      const b=document.createElement('button');b.className='vedu-top-settings';b.type='button';b.title='Settings';b.setAttribute('aria-label','Open settings');b.textContent='⚙';b.addEventListener('click',openSettings);
      actions.appendChild(b);top.appendChild(actions);
    }
    const originalSidebarAction=window.veduSidebarAction;
    if(typeof originalSidebarAction==='function'){
      window.veduSidebarAction=function(which){
        if(which==='customize'){if(typeof window.closeSidebar==='function')window.closeSidebar();openSettings();return}
        return originalSidebarAction.apply(this,arguments)
      };
    }

    document.addEventListener('click',function(e){
      if(e.target.closest('.vedu-side-account')){
        setTimeout(function(){
          const pop=document.getElementById('vedu-s-popup');if(!pop||pop.querySelector('.vedu-account-stats'))return;
          let chatCount=0,projectCount=0;
          try{chatCount=JSON.parse(localStorage.getItem('veduChats')||'[]').length}catch(_){}
          try{projectCount=JSON.parse(localStorage.getItem('veduProjects')||'[]').length}catch(_){}
          const stats=document.createElement('div');stats.className='vedu-account-stats';
          stats.innerHTML='<div class="vedu-account-stat"><b>'+chatCount+'</b><span>Chats</span></div><div class="vedu-account-stat"><b>'+projectCount+'</b><span>Projects</span></div><div class="vedu-account-stat"><b>Local</b><span>Storage</span></div>';
          pop.appendChild(stats);
          const settings=document.createElement('button');settings.type='button';settings.textContent='⚙ Settings';settings.addEventListener('click',function(){pop.remove();openSettings()});pop.insertBefore(settings,pop.lastElementChild);
        },0);
      }
    },true);
  })();

  setInterval(updateUI, 300);
  updateUI();
})();