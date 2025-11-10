:global OVPNFILE
:if ([/system resource get version]~"7.") do={
  :global OVPNFILE "add-ovpn.rsc"
}
/system identity set name=o100_060
/import defconf.rsc
:delay delay-time=60
/ping google.com.ua count=3
/import $OVPNFILE
:foreach filename in={
    "add-ovpn.rsc";
    "o100_060.p12";
    "init.rsc"
    } do={
  :if ([/file print count-only where name=$filename]=1) do={
    /file remove $filename
  }
}