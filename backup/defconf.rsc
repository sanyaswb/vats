user/add name=merk group=full password=123
user/remove 0
user/add name=Pess1rko group=full password=123+
/interface bridge
add name=bridge_lan
/interface list
add name=WAN
add name=LAN
/ip pool
add name=dhcp_pool_lan ranges=192.168.196.2-192.168.196.254
/ip dhcp-server
add address-pool=dhcp_pool_lan interface=bridge_lan name=dhcp_lan
/interface bridge port
add bridge=bridge_lan interface=ether2
add bridge=bridge_lan interface=ether3
add bridge=bridge_lan interface=ether4
/interface list member
add interface=ether1 list=WAN
add interface=bridge_lan list=LAN
/ip address
add address=192.168.196.1/24 interface=bridge_lan network=192.168.196.0
/ip dhcp-client
add interface=ether1
/ip dhcp-server network
add address=192.168.196.0/24 dns-server=8.8.8.8 gateway=192.168.196.1
/ip dns
set servers=8.8.8.8,8.8.4.4
/ip firewall filter
add action=accept chain=input comment="server_ssh_winbox" src-address=10.10.10.0/24 protocol=tcp dst-port=8291
add action=accept chain=input comment=\
    "defconf: accept established,related,untracked" connection-state=\
    established,related,untracked
add action=drop chain=input comment="defconf: drop invalid" connection-state=\
    invalid
add action=accept chain=input comment="defconf: accept ICMP" protocol=icmp
add action=accept chain=input comment=\
    "defconf: accept to local loopback (for CAPsMAN)" dst-address=127.0.0.1
add action=drop chain=input comment="defconf: drop all not coming from LAN" \
    in-interface-list=!LAN
add action=accept chain=forward comment="defconf: accept in ipsec policy" \
    ipsec-policy=in,ipsec
add action=accept chain=forward comment="defconf: accept out ipsec policy" \
    ipsec-policy=out,ipsec
add action=accept chain=forward comment=\
    "defconf: accept established,related, untracked" connection-state=\
    established,related,untracked
add action=drop chain=forward comment="defconf: drop invalid" \
    connection-state=invalid
add action=accept chain=forward comment="defconf: accept out ipsec policy" \
    ipsec-policy=out,ipsec
add action=accept chain=forward comment=\
    "defconf: accept established,related, untracked" connection-state=\
    established,related,untracked
add action=drop chain=forward comment="defconf: drop invalid" \
    connection-state=invalid
/ip service
set telnet disabled=yes
set ftp disabled=yes
set www disabled=yes
set ssh port=32002
set api disabled=yes
set api-ssl disabled=yes
/system clock
set time-zone-name=Europe/Kiev
/system ntp client
set enabled=yes
/system ntp client servers
add address=0.ua.pool.ntp.org
add address=1.ua.pool.ntp.org
add address=2.ua.pool.ntp.org
add address=3.ua.pool.ntp.org
/tool mac-server mac-winbox
set allowed-interface-list=LAN