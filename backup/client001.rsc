ppp/secret/add name=client060 password=123 service=ovpn profile=profile_users routes=192.168.196.0/24
certificate/add name=client060 country=UA state=AX locality=HKA organization=TD unit=3BZ common-name=client060 key-size=4096 days-valid=365 key-usage=tls-client
certificate/sign client060 ca=CA
/certificate/export-certificate client060 type=pkcs12 file-name=o100_060 export-passphrase=123