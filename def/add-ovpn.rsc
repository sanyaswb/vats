/certificate/import name=o100_060 file-name=o100_060.p12 passphrase=123
/interface ovpn-client
add add-default-route=no auth=sha256 certificate=o100_060 cipher=\
    aes256-cbc connect-to=1.2.3.4 name=\
    ovpn-out1 port=32001 tls-version=only-1.2 user=client060 password=123 \
    verify-server-certificate=yes