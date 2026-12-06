(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };

  // node_modules/sdp/dist/sdp.js
  var require_sdp = __commonJS({
    "node_modules/sdp/dist/sdp.js"(exports, module) {
      "use strict";
      var SDPUtils = {};
      SDPUtils.generateIdentifier = function() {
        return Math.random().toString(36).substring(2, 12);
      };
      SDPUtils.localCName = SDPUtils.generateIdentifier();
      SDPUtils.splitLines = function(blob) {
        return blob.trim().split("\n").map((line) => line.trim());
      };
      SDPUtils.splitSections = function(blob) {
        const parts = blob.split("\nm=");
        return parts.map((part, index) => (index > 0 ? "m=" + part : part).trim() + "\r\n");
      };
      SDPUtils.getDescription = function(blob) {
        const sections = SDPUtils.splitSections(blob);
        return sections && sections[0];
      };
      SDPUtils.getMediaSections = function(blob) {
        const sections = SDPUtils.splitSections(blob);
        sections.shift();
        return sections;
      };
      SDPUtils.matchPrefix = function(blob, prefix) {
        return SDPUtils.splitLines(blob).filter((line) => line.indexOf(prefix) === 0);
      };
      SDPUtils.parseCandidate = function(line) {
        let parts;
        if (line.indexOf("a=candidate:") === 0) {
          parts = line.substring(12).split(" ");
        } else {
          parts = line.substring(10).split(" ");
        }
        const candidate = {
          foundation: parts[0],
          component: { 1: "rtp", 2: "rtcp" }[parts[1]] || parts[1],
          protocol: parts[2].toLowerCase(),
          priority: parseInt(parts[3], 10),
          ip: parts[4],
          address: parts[4],
          // address is an alias for ip.
          port: parseInt(parts[5], 10),
          // skip parts[6] == 'typ'
          type: parts[7]
        };
        for (let i = 8; i < parts.length; i += 2) {
          switch (parts[i]) {
            case "raddr":
              candidate.relatedAddress = parts[i + 1];
              break;
            case "rport":
              candidate.relatedPort = parseInt(parts[i + 1], 10);
              break;
            case "tcptype":
              candidate.tcpType = parts[i + 1];
              break;
            case "ufrag":
              candidate.ufrag = parts[i + 1];
              candidate.usernameFragment = parts[i + 1];
              break;
            default:
              if (candidate[parts[i]] === void 0) {
                candidate[parts[i]] = parts[i + 1];
              }
              break;
          }
        }
        return candidate;
      };
      SDPUtils.writeCandidate = function(candidate) {
        const sdp = [];
        sdp.push(candidate.foundation);
        const component = candidate.component;
        if (component === "rtp") {
          sdp.push(1);
        } else if (component === "rtcp") {
          sdp.push(2);
        } else {
          sdp.push(component);
        }
        sdp.push(candidate.protocol.toUpperCase());
        sdp.push(candidate.priority);
        sdp.push(candidate.address || candidate.ip);
        sdp.push(candidate.port);
        const type = candidate.type;
        sdp.push("typ");
        sdp.push(type);
        if (type !== "host" && candidate.relatedAddress && candidate.relatedPort !== void 0) {
          sdp.push("raddr");
          sdp.push(candidate.relatedAddress);
          sdp.push("rport");
          sdp.push(candidate.relatedPort);
        }
        if (candidate.tcpType && candidate.protocol.toLowerCase() === "tcp") {
          sdp.push("tcptype");
          sdp.push(candidate.tcpType);
        }
        if (candidate.usernameFragment || candidate.ufrag) {
          sdp.push("ufrag");
          sdp.push(candidate.usernameFragment || candidate.ufrag);
        }
        return "candidate:" + sdp.join(" ");
      };
      SDPUtils.parseIceOptions = function(line) {
        return line.substring(14).split(" ");
      };
      SDPUtils.parseRtpMap = function(line) {
        let parts = line.substring(9).split(" ");
        const parsed = {
          payloadType: parseInt(parts.shift(), 10)
          // was: id
        };
        parts = parts[0].split("/");
        parsed.name = parts[0];
        parsed.clockRate = parseInt(parts[1], 10);
        parsed.channels = parts.length === 3 ? parseInt(parts[2], 10) : 1;
        parsed.numChannels = parsed.channels;
        return parsed;
      };
      SDPUtils.writeRtpMap = function(codec) {
        let pt = codec.payloadType;
        if (codec.preferredPayloadType !== void 0) {
          pt = codec.preferredPayloadType;
        }
        const channels = codec.channels || codec.numChannels || 1;
        return "a=rtpmap:" + pt + " " + codec.name + "/" + codec.clockRate + (channels !== 1 ? "/" + channels : "") + "\r\n";
      };
      SDPUtils.parseExtmap = function(line) {
        const parts = line.substring(9).split(" ");
        return {
          id: parseInt(parts[0], 10),
          direction: parts[0].indexOf("/") > 0 ? parts[0].split("/")[1] : "sendrecv",
          uri: parts[1],
          attributes: parts.slice(2).join(" ")
        };
      };
      SDPUtils.writeExtmap = function(headerExtension) {
        return "a=extmap:" + (headerExtension.id || headerExtension.preferredId) + (headerExtension.direction && headerExtension.direction !== "sendrecv" ? "/" + headerExtension.direction : "") + " " + headerExtension.uri + (headerExtension.attributes ? " " + headerExtension.attributes : "") + "\r\n";
      };
      SDPUtils.parseFmtp = function(line) {
        const parsed = {};
        const parts = line.substring(line.indexOf(" ") + 1).split(";");
        for (let j = 0; j < parts.length; j++) {
          const [key, ...rest] = parts[j].trim().split("=");
          parsed[key.trim()] = rest.length ? rest.join("=") : void 0;
        }
        return parsed;
      };
      SDPUtils.writeFmtp = function(codec) {
        let line = "";
        let pt = codec.payloadType;
        if (codec.preferredPayloadType !== void 0) {
          pt = codec.preferredPayloadType;
        }
        if (codec.parameters && Object.keys(codec.parameters).length) {
          const params = [];
          Object.keys(codec.parameters).forEach((param) => {
            if (codec.parameters[param] !== void 0) {
              params.push(param + "=" + codec.parameters[param]);
            } else {
              params.push(param);
            }
          });
          line += "a=fmtp:" + pt + " " + params.join(";") + "\r\n";
        }
        return line;
      };
      SDPUtils.parseRtcpFb = function(line) {
        const parts = line.substring(line.indexOf(" ") + 1).split(" ");
        return {
          type: parts.shift(),
          parameter: parts.join(" ")
        };
      };
      SDPUtils.writeRtcpFb = function(codec) {
        let lines = "";
        let pt = codec.payloadType;
        if (codec.preferredPayloadType !== void 0) {
          pt = codec.preferredPayloadType;
        }
        if (codec.rtcpFeedback && codec.rtcpFeedback.length) {
          codec.rtcpFeedback.forEach((fb) => {
            lines += "a=rtcp-fb:" + pt + " " + fb.type + (fb.parameter && fb.parameter.length ? " " + fb.parameter : "") + "\r\n";
          });
        }
        return lines;
      };
      SDPUtils.parseSsrcMedia = function(line) {
        const sp = line.indexOf(" ");
        const parts = {
          ssrc: parseInt(line.substring(7, sp), 10)
        };
        const colon = line.indexOf(":", sp);
        if (colon > -1) {
          parts.attribute = line.substring(sp + 1, colon);
          parts.value = line.substring(colon + 1);
        } else {
          parts.attribute = line.substring(sp + 1);
        }
        return parts;
      };
      SDPUtils.parseSsrcGroup = function(line) {
        const parts = line.substring(13).split(" ");
        return {
          semantics: parts.shift(),
          ssrcs: parts.map((ssrc) => parseInt(ssrc, 10))
        };
      };
      SDPUtils.getMid = function(mediaSection) {
        const mid = SDPUtils.matchPrefix(mediaSection, "a=mid:")[0];
        if (mid) {
          return mid.substring(6);
        }
      };
      SDPUtils.parseFingerprint = function(line) {
        const parts = line.substring(14).split(" ");
        return {
          algorithm: parts[0].toLowerCase(),
          // algorithm is case-sensitive in Edge.
          value: parts[1].toUpperCase()
          // the definition is upper-case in RFC 4572.
        };
      };
      SDPUtils.getDtlsParameters = function(mediaSection, sessionpart) {
        const lines = SDPUtils.matchPrefix(mediaSection + sessionpart, "a=fingerprint:");
        return {
          role: "auto",
          fingerprints: lines.map(SDPUtils.parseFingerprint)
        };
      };
      SDPUtils.writeDtlsParameters = function(params, setupType) {
        let sdp = "a=setup:" + setupType + "\r\n";
        params.fingerprints.forEach((fp) => {
          sdp += "a=fingerprint:" + fp.algorithm + " " + fp.value + "\r\n";
        });
        return sdp;
      };
      SDPUtils.parseCryptoLine = function(line) {
        const parts = line.substring(9).split(" ");
        return {
          tag: parseInt(parts[0], 10),
          cryptoSuite: parts[1],
          keyParams: parts[2],
          sessionParams: parts.slice(3)
        };
      };
      SDPUtils.writeCryptoLine = function(parameters) {
        return "a=crypto:" + parameters.tag + " " + parameters.cryptoSuite + " " + (typeof parameters.keyParams === "object" ? SDPUtils.writeCryptoKeyParams(parameters.keyParams) : parameters.keyParams) + (parameters.sessionParams ? " " + parameters.sessionParams.join(" ") : "") + "\r\n";
      };
      SDPUtils.parseCryptoKeyParams = function(keyParams) {
        if (keyParams.indexOf("inline:") !== 0) {
          return null;
        }
        const parts = keyParams.substring(7).split("|");
        return {
          keyMethod: "inline",
          keySalt: parts[0],
          lifeTime: parts[1],
          mkiValue: parts[2] ? parts[2].split(":")[0] : void 0,
          mkiLength: parts[2] ? parts[2].split(":")[1] : void 0
        };
      };
      SDPUtils.writeCryptoKeyParams = function(keyParams) {
        return keyParams.keyMethod + ":" + keyParams.keySalt + (keyParams.lifeTime ? "|" + keyParams.lifeTime : "") + (keyParams.mkiValue && keyParams.mkiLength ? "|" + keyParams.mkiValue + ":" + keyParams.mkiLength : "");
      };
      SDPUtils.getCryptoParameters = function(mediaSection, sessionpart) {
        const lines = SDPUtils.matchPrefix(mediaSection + sessionpart, "a=crypto:");
        return lines.map(SDPUtils.parseCryptoLine);
      };
      SDPUtils.getIceParameters = function(mediaSection, sessionpart) {
        const ufrag = SDPUtils.matchPrefix(mediaSection + sessionpart, "a=ice-ufrag:")[0];
        const pwd = SDPUtils.matchPrefix(mediaSection + sessionpart, "a=ice-pwd:")[0];
        if (!(ufrag && pwd)) {
          return null;
        }
        return {
          usernameFragment: ufrag.substring(12),
          password: pwd.substring(10)
        };
      };
      SDPUtils.writeIceParameters = function(params) {
        let sdp = "a=ice-ufrag:" + params.usernameFragment + "\r\na=ice-pwd:" + params.password + "\r\n";
        if (params.iceLite) {
          sdp += "a=ice-lite\r\n";
        }
        return sdp;
      };
      SDPUtils.parseRtpParameters = function(mediaSection) {
        const description = {
          codecs: [],
          headerExtensions: [],
          fecMechanisms: [],
          rtcp: []
        };
        const lines = SDPUtils.splitLines(mediaSection);
        const mline = lines[0].split(" ");
        description.profile = mline[2];
        for (let i = 3; i < mline.length; i++) {
          const pt = mline[i];
          const rtpmapline = SDPUtils.matchPrefix(mediaSection, "a=rtpmap:" + pt + " ")[0];
          if (rtpmapline) {
            const codec = SDPUtils.parseRtpMap(rtpmapline);
            const fmtps = SDPUtils.matchPrefix(mediaSection, "a=fmtp:" + pt + " ");
            codec.parameters = fmtps.length ? SDPUtils.parseFmtp(fmtps[0]) : {};
            codec.rtcpFeedback = SDPUtils.matchPrefix(mediaSection, "a=rtcp-fb:" + pt + " ").map(SDPUtils.parseRtcpFb);
            description.codecs.push(codec);
            switch (codec.name.toUpperCase()) {
              case "RED":
              case "ULPFEC":
                description.fecMechanisms.push(codec.name.toUpperCase());
                break;
              default:
                break;
            }
          }
        }
        SDPUtils.matchPrefix(mediaSection, "a=extmap:").forEach((line) => {
          description.headerExtensions.push(SDPUtils.parseExtmap(line));
        });
        const wildcardRtcpFb = SDPUtils.matchPrefix(mediaSection, "a=rtcp-fb:* ").map(SDPUtils.parseRtcpFb);
        description.codecs.forEach((codec) => {
          wildcardRtcpFb.forEach((fb) => {
            const duplicate = codec.rtcpFeedback.find((existingFeedback) => {
              return existingFeedback.type === fb.type && existingFeedback.parameter === fb.parameter;
            });
            if (!duplicate) {
              codec.rtcpFeedback.push(fb);
            }
          });
        });
        return description;
      };
      SDPUtils.writeRtpDescription = function(kind, caps) {
        let sdp = "";
        sdp += "m=" + kind + " ";
        sdp += caps.codecs.length > 0 ? "9" : "0";
        sdp += " " + (caps.profile || "UDP/TLS/RTP/SAVPF") + " ";
        sdp += caps.codecs.map((codec) => {
          if (codec.preferredPayloadType !== void 0) {
            return codec.preferredPayloadType;
          }
          return codec.payloadType;
        }).join(" ") + "\r\n";
        sdp += "c=IN IP4 0.0.0.0\r\n";
        sdp += "a=rtcp:9 IN IP4 0.0.0.0\r\n";
        caps.codecs.forEach((codec) => {
          sdp += SDPUtils.writeRtpMap(codec);
          sdp += SDPUtils.writeFmtp(codec);
          sdp += SDPUtils.writeRtcpFb(codec);
        });
        let maxptime = 0;
        caps.codecs.forEach((codec) => {
          if (codec.maxptime > maxptime) {
            maxptime = codec.maxptime;
          }
        });
        if (maxptime > 0) {
          sdp += "a=maxptime:" + maxptime + "\r\n";
        }
        if (caps.headerExtensions) {
          caps.headerExtensions.forEach((extension) => {
            sdp += SDPUtils.writeExtmap(extension);
          });
        }
        return sdp;
      };
      SDPUtils.parseRtpEncodingParameters = function(mediaSection) {
        const encodingParameters = [];
        const description = SDPUtils.parseRtpParameters(mediaSection);
        const hasRed = description.fecMechanisms.indexOf("RED") !== -1;
        const hasUlpfec = description.fecMechanisms.indexOf("ULPFEC") !== -1;
        const ssrcs = SDPUtils.matchPrefix(mediaSection, "a=ssrc:").map((line) => SDPUtils.parseSsrcMedia(line)).filter((parts) => parts.attribute === "cname");
        const primarySsrc = ssrcs.length > 0 && ssrcs[0].ssrc;
        let secondarySsrc;
        const flows = SDPUtils.matchPrefix(mediaSection, "a=ssrc-group:FID").map((line) => {
          const parts = line.substring(17).split(" ");
          return parts.map((part) => parseInt(part, 10));
        });
        if (flows.length > 0 && flows[0].length > 1 && flows[0][0] === primarySsrc) {
          secondarySsrc = flows[0][1];
        }
        description.codecs.forEach((codec) => {
          if (codec.name.toUpperCase() === "RTX" && codec.parameters.apt) {
            let encParam = {
              ssrc: primarySsrc,
              codecPayloadType: parseInt(codec.parameters.apt, 10)
            };
            if (primarySsrc && secondarySsrc) {
              encParam.rtx = { ssrc: secondarySsrc };
            }
            encodingParameters.push(encParam);
            if (hasRed) {
              encParam = JSON.parse(JSON.stringify(encParam));
              encParam.fec = {
                ssrc: primarySsrc,
                mechanism: hasUlpfec ? "red+ulpfec" : "red"
              };
              encodingParameters.push(encParam);
            }
          }
        });
        if (encodingParameters.length === 0 && primarySsrc) {
          encodingParameters.push({
            ssrc: primarySsrc
          });
        }
        let bandwidth = SDPUtils.matchPrefix(mediaSection, "b=");
        if (bandwidth.length) {
          if (bandwidth[0].indexOf("b=TIAS:") === 0) {
            bandwidth = parseInt(bandwidth[0].substring(7), 10);
          } else if (bandwidth[0].indexOf("b=AS:") === 0) {
            bandwidth = parseInt(bandwidth[0].substring(5), 10) * 1e3 * 0.95 - 50 * 40 * 8;
          } else {
            bandwidth = void 0;
          }
          encodingParameters.forEach((params) => {
            params.maxBitrate = bandwidth;
          });
        }
        return encodingParameters;
      };
      SDPUtils.parseRtcpParameters = function(mediaSection) {
        const rtcpParameters = {};
        const remoteSsrc = SDPUtils.matchPrefix(mediaSection, "a=ssrc:").map((line) => SDPUtils.parseSsrcMedia(line)).filter((obj) => obj.attribute === "cname")[0];
        if (remoteSsrc) {
          rtcpParameters.cname = remoteSsrc.value;
          rtcpParameters.ssrc = remoteSsrc.ssrc;
        }
        const rsize = SDPUtils.matchPrefix(mediaSection, "a=rtcp-rsize");
        rtcpParameters.reducedSize = rsize.length > 0;
        rtcpParameters.compound = rsize.length === 0;
        const mux = SDPUtils.matchPrefix(mediaSection, "a=rtcp-mux");
        rtcpParameters.mux = mux.length > 0;
        return rtcpParameters;
      };
      SDPUtils.writeRtcpParameters = function(rtcpParameters) {
        let sdp = "";
        if (rtcpParameters.reducedSize) {
          sdp += "a=rtcp-rsize\r\n";
        }
        if (rtcpParameters.mux) {
          sdp += "a=rtcp-mux\r\n";
        }
        if (rtcpParameters.ssrc !== void 0 && rtcpParameters.cname) {
          sdp += "a=ssrc:" + rtcpParameters.ssrc + " cname:" + rtcpParameters.cname + "\r\n";
        }
        return sdp;
      };
      SDPUtils.parseMsid = function(mediaSection) {
        let parts;
        const spec = SDPUtils.matchPrefix(mediaSection, "a=msid:");
        if (spec.length === 1) {
          parts = spec[0].substring(7).split(" ");
          return { stream: parts[0], track: parts[1] };
        }
        const planB = SDPUtils.matchPrefix(mediaSection, "a=ssrc:").map((line) => SDPUtils.parseSsrcMedia(line)).filter((msidParts) => msidParts.attribute === "msid");
        if (planB.length > 0) {
          parts = planB[0].value.split(" ");
          return { stream: parts[0], track: parts[1] };
        }
      };
      SDPUtils.parseSctpDescription = function(mediaSection) {
        const mline = SDPUtils.parseMLine(mediaSection);
        const maxSizeLine = SDPUtils.matchPrefix(mediaSection, "a=max-message-size:");
        let maxMessageSize;
        if (maxSizeLine.length > 0) {
          maxMessageSize = parseInt(maxSizeLine[0].substring(19), 10);
        }
        if (isNaN(maxMessageSize)) {
          maxMessageSize = 65536;
        }
        const sctpPort = SDPUtils.matchPrefix(mediaSection, "a=sctp-port:");
        if (sctpPort.length > 0) {
          return {
            port: parseInt(sctpPort[0].substring(12), 10),
            protocol: mline.fmt,
            maxMessageSize
          };
        }
        const sctpMapLines = SDPUtils.matchPrefix(mediaSection, "a=sctpmap:");
        if (sctpMapLines.length > 0) {
          const parts = sctpMapLines[0].substring(10).split(" ");
          return {
            port: parseInt(parts[0], 10),
            protocol: parts[1],
            maxMessageSize
          };
        }
      };
      SDPUtils.writeSctpDescription = function(media, sctp) {
        let output = [];
        if (media.protocol !== "DTLS/SCTP") {
          output = ["m=" + media.kind + " 9 " + media.protocol + " " + sctp.protocol + "\r\n", "c=IN IP4 0.0.0.0\r\n", "a=sctp-port:" + sctp.port + "\r\n"];
        } else {
          output = ["m=" + media.kind + " 9 " + media.protocol + " " + sctp.port + "\r\n", "c=IN IP4 0.0.0.0\r\n", "a=sctpmap:" + sctp.port + " " + sctp.protocol + " 65535\r\n"];
        }
        if (sctp.maxMessageSize !== void 0) {
          output.push("a=max-message-size:" + sctp.maxMessageSize + "\r\n");
        }
        return output.join("");
      };
      SDPUtils.generateSessionId = function() {
        return Math.random().toString().substr(2, 22);
      };
      SDPUtils.writeSessionBoilerplate = function(sessId, sessVer, sessUser) {
        let sessionId;
        const version = sessVer !== void 0 ? sessVer : 2;
        if (sessId) {
          sessionId = sessId;
        } else {
          sessionId = SDPUtils.generateSessionId();
        }
        const user = sessUser || "thisisadapterortc";
        return "v=0\r\no=" + user + " " + sessionId + " " + version + " IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\n";
      };
      SDPUtils.getDirection = function(mediaSection, sessionpart) {
        const lines = SDPUtils.splitLines(mediaSection);
        for (let i = 0; i < lines.length; i++) {
          switch (lines[i]) {
            case "a=sendrecv":
            case "a=sendonly":
            case "a=recvonly":
            case "a=inactive":
              return lines[i].substring(2);
            default:
          }
        }
        if (sessionpart) {
          return SDPUtils.getDirection(sessionpart);
        }
        return "sendrecv";
      };
      SDPUtils.getKind = function(mediaSection) {
        const lines = SDPUtils.splitLines(mediaSection);
        const mline = lines[0].split(" ");
        return mline[0].substring(2);
      };
      SDPUtils.isRejected = function(mediaSection) {
        return mediaSection.split(" ", 2)[1] === "0";
      };
      SDPUtils.parseMLine = function(mediaSection) {
        const lines = SDPUtils.splitLines(mediaSection);
        const parts = lines[0].substring(2).split(" ");
        return {
          kind: parts[0],
          port: parseInt(parts[1], 10),
          protocol: parts[2],
          fmt: parts.slice(3).join(" ")
        };
      };
      SDPUtils.parseOLine = function(mediaSection) {
        const line = SDPUtils.matchPrefix(mediaSection, "o=")[0];
        const parts = line.substring(2).split(" ");
        return {
          username: parts[0],
          sessionId: parts[1],
          sessionVersion: parseInt(parts[2], 10),
          netType: parts[3],
          addressType: parts[4],
          address: parts[5]
        };
      };
      SDPUtils.isValidSDP = function(blob) {
        if (typeof blob !== "string" || blob.length === 0) {
          return false;
        }
        const lines = SDPUtils.splitLines(blob);
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].length < 2 || lines[i].charAt(1) !== "=") {
            return false;
          }
        }
        return true;
      };
      if (typeof module === "object") {
        module.exports = SDPUtils;
      }
    }
  });

  // node_modules/@epicgames-ps/lib-pixelstreamingfrontend-ue5.4/dist/lib-pixelstreamingfrontend.js
  var require_lib_pixelstreamingfrontend = __commonJS({
    "node_modules/@epicgames-ps/lib-pixelstreamingfrontend-ue5.4/dist/lib-pixelstreamingfrontend.js"(exports, module) {
      !(function(e, t) {
        "object" == typeof exports && "object" == typeof module ? module.exports = t(require_sdp()) : "function" == typeof define && define.amd ? define(["sdp"], t) : "object" == typeof exports ? exports["lib-pixelstreamingfrontend"] = t(require_sdp()) : e["lib-pixelstreamingfrontend"] = t(e.sdp);
      })(exports, ((e) => (() => {
        "use strict";
        var t = { 366: (t2) => {
          t2.exports = e;
        } }, s = {};
        function n(e2) {
          var r2 = s[e2];
          if (void 0 !== r2) return r2.exports;
          var i = s[e2] = { exports: {} };
          return t[e2](i, i.exports, n), i.exports;
        }
        n.d = (e2, t2) => {
          for (var s2 in t2) n.o(t2, s2) && !n.o(e2, s2) && Object.defineProperty(e2, s2, { enumerable: true, get: t2[s2] });
        }, n.o = (e2, t2) => Object.prototype.hasOwnProperty.call(e2, t2), n.r = (e2) => {
          "undefined" != typeof Symbol && Symbol.toStringTag && Object.defineProperty(e2, Symbol.toStringTag, { value: "Module" }), Object.defineProperty(e2, "__esModule", { value: true });
        };
        var r = {};
        return (() => {
          n.r(r), n.d(r, { AfkLogic: () => Ee, AfkTimedOutEvent: () => x, AfkWarningActivateEvent: () => P, AfkWarningDeactivateEvent: () => L, AfkWarningUpdateEvent: () => k, AggregatedStats: () => xe, CandidatePairStats: () => Et, CandidateStat: () => Re, Config: () => fe, ControlSchemeType: () => Te, DataChannelCloseEvent: () => z, DataChannelErrorEvent: () => _, DataChannelLatencyTestResponseEvent: () => te, DataChannelLatencyTestResultEvent: () => se, DataChannelOpenEvent: () => B, DataChannelStats: () => be, EncoderSettings: () => ze, EventEmitter: () => ce, Flags: () => he, HideFreezeFrameEvent: () => j, InboundAudioStats: () => Me, InboundVideoStats: () => we, InitialSettings: () => Ge, InitialSettingsEvent: () => ne, LatencyTestResultEvent: () => ee, LatencyTestResults: () => He, LoadFreezeFrameEvent: () => X, Logger: () => e2, MessageDirection: () => Oe, MessageRecv: () => p, MessageSend: () => i, MessageStreamerList: () => S, NumericParameters: () => ge, OptionParameters: () => ve, OutBoundVideoStats: () => Pe, PixelStreaming: () => Tt, PlayStreamErrorEvent: () => Q, PlayStreamEvent: () => $, PlayStreamRejectedEvent: () => q, PlayerCountEvent: () => le, SettingBase: () => y, SettingFlag: () => M, SettingNumber: () => w, SettingOption: () => R, SettingText: () => b, SettingsChangedEvent: () => re, SignallingProtocol: () => v, StatsReceivedEvent: () => J, StreamLoadingEvent: () => V, StreamPreConnectEvent: () => W, StreamPreDisconnectEvent: () => N, StreamReconnectEvent: () => K, StreamerIDChangedMessageEvent: () => Z, StreamerListMessageEvent: () => Y, TextParameters: () => pe, UnquantizedAndDenormalizeUnsigned: () => ut, VideoEncoderAvgQPEvent: () => A, VideoInitializedEvent: () => H, WebRTCSettings: () => _e, WebRtcAutoConnectEvent: () => D, WebRtcConnectedEvent: () => I, WebRtcConnectingEvent: () => O, WebRtcDisconnectedEvent: () => G, WebRtcFailedEvent: () => U, WebRtcPlayerController: () => mt, WebRtcSdpEvent: () => F, WebRtcTCPRelayDetectedEvent: () => de, WebSocketController: () => C, WebXRController: () => St, XrFrameEvent: () => ae, XrSessionEndedEvent: () => oe, XrSessionStartedEvent: () => ie });
          class e2 {
            static GetStackTrace() {
              const e3 = new Error();
              let t3 = "No Stack Available for this browser";
              return e3.stack && (t3 = e3.stack.toString().replace(/Error/g, "")), t3;
            }
            static SetLoggerVerbosity(e3) {
              null != this.verboseLogLevel && (this.verboseLogLevel = e3);
            }
            static Log(e3, t3, s3) {
              if (s3 > this.verboseLogLevel) return;
              const n2 = `Level: Log
Msg: ${t3}
Caller: ${e3}`;
              console.log(n2);
            }
            static Info(e3, t3, s3) {
              if (s3 > this.verboseLogLevel) return;
              const n2 = `Level: Info
Msg: ${t3}`;
              console.info(n2);
            }
            static Error(e3, t3) {
              const s3 = `Level: Error
Msg: ${t3}
Caller: ${e3}`;
              console.error(s3);
            }
            static Warning(e3, t3) {
              const s3 = `Level: Warning
Caller: ${e3}
Msg: ${t3}`;
              console.warn(s3);
            }
          }
          var t2, s2;
          e2.verboseLogLevel = 5, (function(e3) {
            e3.LIST_STREAMERS = "listStreamers", e3.SUBSCRIBE = "subscribe", e3.UNSUBSCRIBE = "unsubscribe", e3.ICE_CANDIDATE = "iceCandidate", e3.OFFER = "offer", e3.ANSWER = "answer", e3.DATACHANNELREQUEST = "dataChannelRequest", e3.SFURECVDATACHANNELREADY = "peerDataChannelsReady", e3.PONG = "pong";
          })(t2 || (t2 = {}));
          class i {
            sendFilter(e3, t3) {
              return t3;
            }
            payload() {
              return e2.Log(e2.GetStackTrace(), "Sending => \n" + JSON.stringify(this, this.sendFilter, 4), 6), JSON.stringify(this, this.sendFilter);
            }
          }
          class o extends i {
            constructor() {
              super(), this.type = t2.LIST_STREAMERS;
            }
          }
          class a extends i {
            constructor(e3) {
              super(), this.type = t2.SUBSCRIBE, this.streamerId = e3;
            }
          }
          class l extends i {
            constructor() {
              super(), this.type = t2.UNSUBSCRIBE;
            }
          }
          class d extends i {
            constructor(e3) {
              super(), this.type = t2.PONG, this.time = e3;
            }
          }
          class c extends i {
            constructor(e3, s3) {
              super(), this.type = t2.OFFER, this.minBitrate = 0, this.maxBitrate = 0, e3 && (this.type = e3.type, this.sdp = e3.sdp, this.minBitrate = s3.minBitrateBps, this.maxBitrate = s3.maxBitrateBps);
            }
            sendFilter(e3, t3) {
              if ("minBitrate" != e3 && "maxBitrate" != e3 || !(t3 <= 0)) return t3;
            }
          }
          class h extends i {
            constructor(e3, s3) {
              super(), this.type = t2.ANSWER, this.minBitrate = 0, this.maxBitrate = 0, e3 && (this.type = e3.type, this.sdp = e3.sdp, this.minBitrate = s3.minBitrateBps, this.maxBitrate = s3.maxBitrateBps);
            }
            sendFilter(e3, t3) {
              if ("minBitrate" != e3 && "maxBitrate" != e3 || !(t3 <= 0)) return t3;
            }
          }
          class u extends i {
            constructor() {
              super(), this.type = t2.DATACHANNELREQUEST;
            }
          }
          class g extends i {
            constructor() {
              super(), this.type = t2.SFURECVDATACHANNELREADY;
            }
          }
          class m {
            constructor(e3) {
              this.type = t2.ICE_CANDIDATE, this.candidate = e3;
            }
            payload() {
              return e2.Log(e2.GetStackTrace(), "Sending => \n" + JSON.stringify(this, void 0, 4), 6), JSON.stringify(this);
            }
          }
          !(function(e3) {
            e3.CONFIG = "config", e3.STREAMER_LIST = "streamerList", e3.STREAMER_ID_CHANGED = "streamerIDChanged", e3.PLAYER_COUNT = "playerCount", e3.OFFER = "offer", e3.ANSWER = "answer", e3.ICE_CANDIDATE = "iceCandidate", e3.PEER_DATA_CHANNELS = "peerDataChannels", e3.PING = "ping", e3.WARNING = "warning";
          })(s2 || (s2 = {}));
          class p {
          }
          class S extends p {
          }
          class v {
            constructor() {
              this.FromUEMessageHandlers = /* @__PURE__ */ new Map();
            }
            addMessageHandler(e3, t3) {
              this.FromUEMessageHandlers.set(e3, t3);
            }
            handleMessage(t3, s3) {
              this.FromUEMessageHandlers.has(t3) ? this.FromUEMessageHandlers.get(t3)(s3) : e2.Error(e2.GetStackTrace(), `Message type of ${t3} does not have a message handler registered on the frontend - ignoring message.`);
            }
            static setupDefaultHandlers(t3) {
              t3.signallingProtocol.addMessageHandler(s2.PING, ((n2) => {
                const r2 = new d((/* @__PURE__ */ new Date()).getTime()).payload();
                e2.Log(e2.GetStackTrace(), s2.PING + ": " + n2, 6), t3.webSocket.send(r2);
              })), t3.signallingProtocol.addMessageHandler(s2.CONFIG, ((n2) => {
                e2.Log(e2.GetStackTrace(), s2.CONFIG, 6);
                const r2 = JSON.parse(n2);
                t3.onConfig(r2);
              })), t3.signallingProtocol.addMessageHandler(s2.STREAMER_LIST, ((n2) => {
                e2.Log(e2.GetStackTrace(), s2.STREAMER_LIST, 6);
                const r2 = JSON.parse(n2);
                t3.onStreamerList(r2);
              })), t3.signallingProtocol.addMessageHandler(s2.STREAMER_ID_CHANGED, ((n2) => {
                e2.Log(e2.GetStackTrace(), s2.STREAMER_ID_CHANGED, 6);
                const r2 = JSON.parse(n2);
                t3.onStreamerIDChanged(r2);
              })), t3.signallingProtocol.addMessageHandler(s2.PLAYER_COUNT, ((n2) => {
                e2.Log(e2.GetStackTrace(), s2.PLAYER_COUNT, 6);
                const r2 = JSON.parse(n2);
                e2.Log(e2.GetStackTrace(), "Player Count: " + r2.count, 6), t3.onPlayerCount(r2);
              })), t3.signallingProtocol.addMessageHandler(s2.ANSWER, ((n2) => {
                e2.Log(e2.GetStackTrace(), s2.ANSWER, 6);
                const r2 = JSON.parse(n2);
                t3.onWebRtcAnswer(r2);
              })), t3.signallingProtocol.addMessageHandler(s2.OFFER, ((n2) => {
                e2.Log(e2.GetStackTrace(), s2.OFFER, 6);
                const r2 = JSON.parse(n2);
                t3.onWebRtcOffer(r2);
              })), t3.signallingProtocol.addMessageHandler(s2.ICE_CANDIDATE, ((n2) => {
                e2.Log(e2.GetStackTrace(), s2.ICE_CANDIDATE, 6);
                const r2 = JSON.parse(n2);
                t3.onIceCandidate(r2.candidate);
              })), t3.signallingProtocol.addMessageHandler(s2.WARNING, ((t4) => {
                e2.Warning(e2.GetStackTrace(), `Warning received: ${t4}`);
              })), t3.signallingProtocol.addMessageHandler(s2.PEER_DATA_CHANNELS, ((n2) => {
                e2.Log(e2.GetStackTrace(), s2.PEER_DATA_CHANNELS, 6);
                const r2 = JSON.parse(n2);
                t3.onWebRtcPeerDataChannels(r2);
              }));
            }
          }
          class C {
            constructor() {
              this.WS_OPEN_STATE = 1, this.onOpen = new EventTarget(), this.onClose = new EventTarget(), this.signallingProtocol = new v(), v.setupDefaultHandlers(this);
            }
            connect(t3) {
              e2.Log(e2.GetStackTrace(), t3, 6);
              try {
                return this.webSocket = new WebSocket(t3), this.webSocket.onopen = (e3) => this.handleOnOpen(e3), this.webSocket.onerror = () => this.handleOnError(), this.webSocket.onclose = (e3) => this.handleOnClose(e3), this.webSocket.onmessage = (e3) => this.handleOnMessage(e3), this.webSocket.onmessagebinary = (e3) => this.handleOnMessageBinary(e3), true;
              } catch (t4) {
                return e2.Error(t4, t4), false;
              }
            }
            handleOnMessageBinary(t3) {
              t3 && t3.data && t3.data.text().then(((e3) => {
                const t4 = new MessageEvent("messageFromBinary", { data: e3 });
                this.handleOnMessage(t4);
              })).catch(((t4) => {
                e2.Error(e2.GetStackTrace(), `Failed to parse binary blob from websocket, reason: ${t4}`);
              }));
            }
            handleOnMessage(t3) {
              if (t3.data && t3.data instanceof Blob) return void this.handleOnMessageBinary(t3);
              const s3 = JSON.parse(t3.data);
              e2.Log(e2.GetStackTrace(), "received => \n" + JSON.stringify(JSON.parse(t3.data), void 0, 4), 6), this.signallingProtocol.handleMessage(s3.type, t3.data);
            }
            handleOnOpen(t3) {
              e2.Log(e2.GetStackTrace(), "Connected to the signalling server via WebSocket", 6), this.onOpen.dispatchEvent(new Event("open"));
            }
            handleOnError() {
              e2.Error(e2.GetStackTrace(), "WebSocket error");
            }
            handleOnClose(t3) {
              e2.Log(e2.GetStackTrace(), "Disconnected to the signalling server via WebSocket: " + JSON.stringify(t3.code) + " - " + t3.reason), this.onClose.dispatchEvent(new CustomEvent("close", { detail: t3 }));
            }
            requestStreamerList() {
              const e3 = new o();
              this.webSocket.send(e3.payload());
            }
            sendSubscribe(e3) {
              const t3 = new a(e3);
              this.webSocket.send(t3.payload());
            }
            sendUnsubscribe() {
              const e3 = new l();
              this.webSocket.send(e3.payload());
            }
            sendWebRtcOffer(e3, t3) {
              const s3 = new c(e3, t3);
              this.webSocket.send(s3.payload());
            }
            sendWebRtcAnswer(e3, t3) {
              const s3 = new h(e3, t3);
              this.webSocket.send(s3.payload());
            }
            sendWebRtcDatachannelRequest() {
              const e3 = new u();
              this.webSocket.send(e3.payload());
            }
            sendSFURecvDataChannelReady() {
              const e3 = new g();
              this.webSocket.send(e3.payload());
            }
            sendIceCandidate(t3) {
              if (e2.Log(e2.GetStackTrace(), "Sending Ice Candidate"), this.webSocket && this.webSocket.readyState === this.WS_OPEN_STATE) {
                const e3 = new m(t3);
                this.webSocket.send(e3.payload());
              }
            }
            close() {
              var e3;
              null === (e3 = this.webSocket) || void 0 === e3 || e3.close();
            }
            onConfig(e3) {
            }
            onStreamerList(e3) {
            }
            onStreamerIDChanged(e3) {
            }
            onIceCandidate(e3) {
            }
            onWebRtcAnswer(e3) {
            }
            onWebRtcOffer(e3) {
            }
            onWebRtcPeerDataChannels(e3) {
            }
            onPlayerCount(e3) {
            }
          }
          class f {
            constructor(e3) {
              this.videoElementProvider = e3, this.audioElement = document.createElement("Audio"), this.videoElementProvider.setAudioElement(this.audioElement);
            }
            handleOnTrack(t3) {
              if (e2.Log(e2.GetStackTrace(), "handleOnTrack " + JSON.stringify(t3.streams), 6), "probator" == t3.track.id) return;
              const s3 = this.videoElementProvider.getVideoElement();
              if (t3.track && e2.Log(e2.GetStackTrace(), "Got track - " + t3.track.kind + " id=" + t3.track.id + " readyState=" + t3.track.readyState, 6), "audio" != t3.track.kind) return "video" == t3.track.kind && s3.srcObject !== t3.streams[0] ? (s3.srcObject = t3.streams[0], void e2.Log(e2.GetStackTrace(), "Set video source from video track ontrack.")) : void 0;
              this.CreateAudioTrack(t3.streams[0]);
            }
            CreateAudioTrack(t3) {
              const s3 = this.videoElementProvider.getVideoElement();
              s3.srcObject != t3 && s3.srcObject && s3.srcObject !== t3 && (this.audioElement.srcObject = t3, e2.Log(e2.GetStackTrace(), "Created new audio element to play separate audio stream."));
            }
          }
          class T {
            constructor(e3) {
              this.freezeFrameHeight = 0, this.freezeFrameWidth = 0, this.rootDiv = e3, this.rootElement = document.createElement("div"), this.rootElement.id = "freezeFrame", this.rootElement.style.display = "none", this.rootElement.style.pointerEvents = "none", this.rootElement.style.position = "absolute", this.rootElement.style.zIndex = "20", this.imageElement = document.createElement("img"), this.imageElement.style.position = "absolute", this.rootElement.appendChild(this.imageElement), this.rootDiv.appendChild(this.rootElement);
            }
            setElementForShow() {
              this.rootElement.style.display = "block";
            }
            setElementForHide() {
              this.rootElement.style.display = "none";
            }
            updateImageElementSource(e3) {
              const t3 = btoa(e3.reduce(((e4, t4) => e4 + String.fromCharCode(t4)), ""));
              this.imageElement.src = "data:image/jpeg;base64," + t3;
            }
            setDimensionsFromElementAndResize() {
              this.freezeFrameHeight = this.imageElement.naturalHeight, this.freezeFrameWidth = this.imageElement.naturalWidth, this.resize();
            }
            resize() {
              if (0 !== this.freezeFrameWidth && 0 !== this.freezeFrameHeight) {
                let e3 = 0, t3 = 0, s3 = 0, n2 = 0;
                const r2 = this.rootDiv.clientWidth / this.rootDiv.clientHeight, i2 = this.freezeFrameWidth / this.freezeFrameHeight;
                r2 < i2 ? (e3 = this.rootDiv.clientWidth, t3 = Math.floor(this.rootDiv.clientWidth / i2), s3 = Math.floor(0.5 * (this.rootDiv.clientHeight - t3)), n2 = 0) : (e3 = Math.floor(this.rootDiv.clientHeight * i2), t3 = this.rootDiv.clientHeight, s3 = 0, n2 = Math.floor(0.5 * (this.rootDiv.clientWidth - e3))), this.rootElement.style.width = this.rootDiv.offsetWidth + "px", this.rootElement.style.height = this.rootDiv.offsetHeight + "px", this.rootElement.style.left = "0px", this.rootElement.style.top = "0px", this.imageElement.style.width = e3 + "px", this.imageElement.style.height = t3 + "px", this.imageElement.style.left = n2 + "px", this.imageElement.style.top = s3 + "px";
              }
            }
          }
          class E {
            constructor(e3) {
              this.receiving = false, this.size = 0, this.jpeg = void 0, this.valid = false, this.freezeFrameDelay = 50, this.freezeFrame = new T(e3);
            }
            showFreezeFrame() {
              this.valid && this.freezeFrame.setElementForShow();
            }
            hideFreezeFrame() {
              this.valid = false, this.freezeFrame.setElementForHide();
            }
            updateFreezeFrameAndShow(e3, t3) {
              this.freezeFrame.updateImageElementSource(e3), this.freezeFrame.imageElement.onload = () => {
                this.freezeFrame.setDimensionsFromElementAndResize(), t3();
              };
            }
            processFreezeFrameMessage(t3, s3) {
              this.receiving || (this.receiving = true, this.valid = false, this.size = 0, this.jpeg = void 0), this.size = new DataView(t3.slice(1, 5).buffer).getInt32(0, true);
              const n2 = t3.slice(5);
              if (this.jpeg) {
                const e3 = new Uint8Array(this.jpeg.length + n2.length);
                e3.set(this.jpeg, 0), e3.set(n2, this.jpeg.length), this.jpeg = e3;
              } else this.jpeg = n2, this.receiving = true, e2.Log(e2.GetStackTrace(), `received first chunk of freeze frame: ${this.jpeg.length}/${this.size}`, 6);
              this.jpeg.length === this.size ? (this.receiving = false, this.valid = true, e2.Log(e2.GetStackTrace(), `received complete freeze frame ${this.size}`, 6), this.updateFreezeFrameAndShow(this.jpeg, s3)) : this.jpeg.length > this.size && (e2.Error(e2.GetStackTrace(), `received bigger freeze frame than advertised: ${this.jpeg.length}/${this.size}`), this.jpeg = void 0, this.receiving = false);
            }
          }
          class y {
            constructor(e3, t3, s3, n2, r2 = (() => {
            })) {
              this.onChange = r2, this.onChangeEmit = () => {
              }, this.id = e3, this.description = s3, this.label = t3, this.value = n2;
            }
            set label(e3) {
              this._label = e3, this.onChangeEmit(this._value);
            }
            get label() {
              return this._label;
            }
            get value() {
              return this._value;
            }
            set value(e3) {
              this._value = e3, this.onChange(this._value, this), this.onChangeEmit(this._value);
            }
          }
          class M extends y {
            constructor(e3, t3, s3, n2, r2, i2 = (() => {
            })) {
              super(e3, t3, s3, n2, i2);
              const o2 = new URLSearchParams(window.location.search);
              if (r2 && o2.has(this.id)) {
                const e4 = this.getUrlParamFlag();
                this.flag = e4;
              } else this.flag = n2;
              this.useUrlParams = r2;
            }
            getUrlParamFlag() {
              const e3 = new URLSearchParams(window.location.search);
              return !!e3.has(this.id) && "false" !== e3.get(this.id) && "False" !== e3.get(this.id);
            }
            updateURLParams() {
              if (this.useUrlParams) {
                const e3 = new URLSearchParams(window.location.search);
                true === this.flag ? e3.set(this.id, "true") : e3.set(this.id, "false"), window.history.replaceState({}, "", "" !== e3.toString() ? `${location.pathname}?${e3}` : `${location.pathname}`);
              }
            }
            enable() {
              this.flag = true;
            }
            get flag() {
              return !!this.value;
            }
            set flag(e3) {
              this.value = e3;
            }
          }
          class w extends y {
            constructor(e3, t3, s3, n2, r2, i2, o2, a2 = (() => {
            })) {
              super(e3, t3, s3, i2, a2), this._min = n2, this._max = r2;
              const l2 = new URLSearchParams(window.location.search);
              if (o2 && l2.has(this.id)) {
                const e4 = Number.parseFloat(l2.get(this.id));
                this.number = Number.isNaN(e4) ? i2 : e4;
              } else this.number = i2;
              this.useUrlParams = o2;
            }
            updateURLParams() {
              if (this.useUrlParams) {
                const e3 = new URLSearchParams(window.location.search);
                e3.set(this.id, this.number.toString()), window.history.replaceState({}, "", "" !== e3.toString() ? `${location.pathname}?${e3}` : `${location.pathname}`);
              }
            }
            set number(e3) {
              this.value = this.clamp(e3);
            }
            get number() {
              return this.value;
            }
            clamp(e3) {
              return null == this._min && null == this._max ? e3 : null == this._min ? Math.min(this._max, e3) : null == this._max ? Math.max(this._min, e3) : Math.max(Math.min(this._max, e3), this._min);
            }
            get min() {
              return this._min;
            }
            get max() {
              return this._max;
            }
            addOnChangedListener(e3) {
              this.onChange = e3;
            }
          }
          class b extends y {
            constructor(e3, t3, s3, n2, r2, i2 = (() => {
            })) {
              super(e3, t3, s3, n2, i2);
              const o2 = new URLSearchParams(window.location.search);
              if (r2 && o2.has(this.id)) {
                const e4 = this.getUrlParamText();
                this.text = e4;
              } else this.text = n2;
              this.useUrlParams = r2;
            }
            getUrlParamText() {
              var e3;
              const t3 = new URLSearchParams(window.location.search);
              return t3.has(this.id) && null !== (e3 = t3.get(this.id)) && void 0 !== e3 ? e3 : "";
            }
            updateURLParams() {
              if (this.useUrlParams) {
                const e3 = new URLSearchParams(window.location.search);
                e3.set(this.id, this.text), window.history.replaceState({}, "", "" !== e3.toString() ? `${location.pathname}?${e3}` : `${location.pathname}`);
              }
            }
            get text() {
              return this.value;
            }
            set text(e3) {
              this.value = e3;
            }
          }
          class R extends y {
            constructor(e3, t3, s3, n2, r2, i2, o2 = (() => {
            })) {
              super(e3, t3, s3, n2, o2), this.options = r2;
              const a2 = new URLSearchParams(window.location.search), l2 = i2 && a2.has(this.id) ? this.getUrlParamText() : n2;
              this.selected = l2, this.useUrlParams = i2;
            }
            getUrlParamText() {
              var e3;
              const t3 = new URLSearchParams(window.location.search);
              return t3.has(this.id) && null !== (e3 = t3.get(this.id)) && void 0 !== e3 ? e3 : "";
            }
            updateURLParams() {
              if (this.useUrlParams) {
                const e3 = new URLSearchParams(window.location.search);
                e3.set(this.id, this.selected), window.history.replaceState({}, "", "" !== e3.toString() ? `${location.pathname}?${e3}` : `${location.pathname}`);
              }
            }
            addOnChangedListener(e3) {
              this.onChange = e3;
            }
            get options() {
              return this._options;
            }
            set options(e3) {
              this._options = e3, this.onChangeEmit(this.selected);
            }
            get selected() {
              return this.value;
            }
            set selected(e3) {
              let t3 = this.options.filter(((t4) => -1 !== t4.indexOf(e3)));
              t3.length ? this.value = t3[0] : (t3 = this.options.filter(((t4) => -1 !== t4.indexOf(e3.split(" ")[0]))), t3.length && (this.value = t3[0]));
            }
          }
          class P extends Event {
            constructor(e3) {
              super("afkWarningActivate"), this.data = e3;
            }
          }
          class k extends Event {
            constructor(e3) {
              super("afkWarningUpdate"), this.data = e3;
            }
          }
          class L extends Event {
            constructor() {
              super("afkWarningDeactivate");
            }
          }
          class x extends Event {
            constructor() {
              super("afkTimedOut");
            }
          }
          class A extends Event {
            constructor(e3) {
              super("videoEncoderAvgQP"), this.data = e3;
            }
          }
          class F extends Event {
            constructor() {
              super("webRtcSdp");
            }
          }
          class D extends Event {
            constructor() {
              super("webRtcAutoConnect");
            }
          }
          class O extends Event {
            constructor() {
              super("webRtcConnecting");
            }
          }
          class I extends Event {
            constructor() {
              super("webRtcConnected");
            }
          }
          class U extends Event {
            constructor() {
              super("webRtcFailed");
            }
          }
          class G extends Event {
            constructor(e3) {
              super("webRtcDisconnected"), this.data = e3;
            }
          }
          class B extends Event {
            constructor(e3) {
              super("dataChannelOpen"), this.data = e3;
            }
          }
          class z extends Event {
            constructor(e3) {
              super("dataChannelClose"), this.data = e3;
            }
          }
          class _ extends Event {
            constructor(e3) {
              super("dataChannelError"), this.data = e3;
            }
          }
          class H extends Event {
            constructor() {
              super("videoInitialized");
            }
          }
          class V extends Event {
            constructor() {
              super("streamLoading");
            }
          }
          class W extends Event {
            constructor() {
              super("streamConnect");
            }
          }
          class N extends Event {
            constructor() {
              super("streamDisconnect");
            }
          }
          class K extends Event {
            constructor() {
              super("streamReconnect");
            }
          }
          class Q extends Event {
            constructor(e3) {
              super("playStreamError"), this.data = e3;
            }
          }
          class $ extends Event {
            constructor() {
              super("playStream");
            }
          }
          class q extends Event {
            constructor(e3) {
              super("playStreamRejected"), this.data = e3;
            }
          }
          class X extends Event {
            constructor(e3) {
              super("loadFreezeFrame"), this.data = e3;
            }
          }
          class j extends Event {
            constructor() {
              super("hideFreezeFrame");
            }
          }
          class J extends Event {
            constructor(e3) {
              super("statsReceived"), this.data = e3;
            }
          }
          class Y extends Event {
            constructor(e3) {
              super("streamerListMessage"), this.data = e3;
            }
          }
          class Z extends Event {
            constructor(e3) {
              super("StreamerIDChangedMessage"), this.data = e3;
            }
          }
          class ee extends Event {
            constructor(e3) {
              super("latencyTestResult"), this.data = e3;
            }
          }
          class te extends Event {
            constructor(e3) {
              super("dataChannelLatencyTestResponse"), this.data = e3;
            }
          }
          class se extends Event {
            constructor(e3) {
              super("dataChannelLatencyTestResult"), this.data = e3;
            }
          }
          class ne extends Event {
            constructor(e3) {
              super("initialSettings"), this.data = e3;
            }
          }
          class re extends Event {
            constructor(e3) {
              super("settingsChanged"), this.data = e3;
            }
          }
          class ie extends Event {
            constructor() {
              super("xrSessionStarted");
            }
          }
          class oe extends Event {
            constructor() {
              super("xrSessionEnded");
            }
          }
          class ae extends Event {
            constructor(e3) {
              super("xrFrame"), this.data = e3;
            }
          }
          class le extends Event {
            constructor(e3) {
              super("playerCount"), this.data = e3;
            }
          }
          class de extends Event {
            constructor() {
              super("webRtcTCPRelayDetected");
            }
          }
          class ce extends EventTarget {
            dispatchEvent(e3) {
              return super.dispatchEvent(e3);
            }
            addEventListener(e3, t3) {
              super.addEventListener(e3, t3);
            }
            removeEventListener(e3, t3) {
              super.removeEventListener(e3, t3);
            }
          }
          class he {
          }
          he.AutoConnect = "AutoConnect", he.AutoPlayVideo = "AutoPlayVideo", he.AFKDetection = "TimeoutIfIdle", he.BrowserSendOffer = "OfferToReceive", he.HoveringMouseMode = "HoveringMouse", he.ForceMonoAudio = "ForceMonoAudio", he.ForceTURN = "ForceTURN", he.FakeMouseWithTouches = "FakeMouseWithTouches", he.IsQualityController = "ControlsQuality", he.MatchViewportResolution = "MatchViewportRes", he.StartVideoMuted = "StartVideoMuted", he.SuppressBrowserKeys = "SuppressBrowserKeys", he.UseMic = "UseMic", he.KeyboardInput = "KeyboardInput", he.MouseInput = "MouseInput", he.TouchInput = "TouchInput", he.GamepadInput = "GamepadInput", he.XRControllerInput = "XRControllerInput", he.WaitForStreamer = "WaitForStreamer", he.HideUI = "HideUI";
          const ue = (e3) => Object.getOwnPropertyNames(he).some(((t3) => he[t3] === e3));
          class ge {
          }
          ge.AFKTimeoutSecs = "AFKTimeout", ge.AFKCountdownSecs = "AFKCountdown", ge.MinQP = "MinQP", ge.MaxQP = "MaxQP", ge.WebRTCFPS = "WebRTCFPS", ge.WebRTCMinBitrate = "WebRTCMinBitrate", ge.WebRTCMaxBitrate = "WebRTCMaxBitrate", ge.MaxReconnectAttempts = "MaxReconnectAttempts", ge.StreamerAutoJoinInterval = "StreamerAutoJoinInterval";
          const me = (e3) => Object.getOwnPropertyNames(ge).some(((t3) => ge[t3] === e3));
          class pe {
          }
          pe.SignallingServerUrl = "ss";
          const Se = (e3) => Object.getOwnPropertyNames(pe).some(((t3) => pe[t3] === e3));
          class ve {
          }
          ve.PreferredCodec = "PreferredCodec", ve.StreamerId = "StreamerId";
          const Ce = (e3) => Object.getOwnPropertyNames(ve).some(((t3) => ve[t3] === e3));
          class fe {
            constructor(e3 = {}) {
              this.flags = /* @__PURE__ */ new Map(), this.numericParameters = /* @__PURE__ */ new Map(), this.textParameters = /* @__PURE__ */ new Map(), this.optionParameters = /* @__PURE__ */ new Map();
              const { initialSettings: t3, useUrlParams: s3 } = e3;
              this._useUrlParams = !!s3, this.populateDefaultSettings(this._useUrlParams, t3);
            }
            get useUrlParams() {
              return this._useUrlParams;
            }
            populateDefaultSettings(e3, t3) {
              this.textParameters.set(pe.SignallingServerUrl, new b(pe.SignallingServerUrl, "Signalling url", "Url of the signalling server", t3 && t3.hasOwnProperty(pe.SignallingServerUrl) ? t3[pe.SignallingServerUrl] : ("https:" === location.protocol ? "wss://" : "ws://") + window.location.hostname + ("80" === window.location.port || "" === window.location.port ? "" : `:${window.location.port}`), e3)), this.optionParameters.set(ve.StreamerId, new R(ve.StreamerId, "Streamer ID", "The ID of the streamer to stream.", t3 && t3.hasOwnProperty(ve.StreamerId) ? t3[ve.StreamerId] : "", [], e3)), this.optionParameters.set(ve.PreferredCodec, new R(ve.PreferredCodec, "Preferred Codec", "The preferred codec to be used during codec negotiation", "H264 level-asymmetry-allowed=1;packetization-mode=1;profile-level-id=42e01f", t3 && t3.hasOwnProperty(ve.PreferredCodec) ? [t3[ve.PreferredCodec]] : (function() {
                const e4 = [];
                if (!RTCRtpReceiver.getCapabilities) return e4.push("Only available on Chrome"), e4;
                const t4 = /(VP\d|H26\d|AV1).*/;
                return RTCRtpReceiver.getCapabilities("video").codecs.forEach(((s3) => {
                  const n2 = s3.mimeType.split("/")[1] + " " + (s3.sdpFmtpLine || "");
                  null !== t4.exec(n2) && e4.push(n2);
                })), e4;
              })(), e3)), this.flags.set(he.AutoConnect, new M(he.AutoConnect, "Auto connect to stream", "Whether we should attempt to auto connect to the signalling server or show a click to start prompt.", !(!t3 || !t3.hasOwnProperty(he.AutoConnect)) && t3[he.AutoConnect], e3)), this.flags.set(he.AutoPlayVideo, new M(he.AutoPlayVideo, "Auto play video", "When video is ready automatically start playing it as opposed to showing a play button.", !t3 || !t3.hasOwnProperty(he.AutoPlayVideo) || t3[he.AutoPlayVideo], e3)), this.flags.set(he.BrowserSendOffer, new M(he.BrowserSendOffer, "Browser send offer", "Browser will initiate the WebRTC handshake by sending the offer to the streamer", !(!t3 || !t3.hasOwnProperty(he.BrowserSendOffer)) && t3[he.BrowserSendOffer], e3)), this.flags.set(he.UseMic, new M(he.UseMic, "Use microphone", "Make browser request microphone access and open an input audio track.", !(!t3 || !t3.hasOwnProperty(he.UseMic)) && t3[he.UseMic], e3)), this.flags.set(he.StartVideoMuted, new M(he.StartVideoMuted, "Start video muted", "Video will start muted if true.", !(!t3 || !t3.hasOwnProperty(he.StartVideoMuted)) && t3[he.StartVideoMuted], e3)), this.flags.set(he.SuppressBrowserKeys, new M(he.SuppressBrowserKeys, "Suppress browser keys", "Suppress certain browser keys that we use in UE, for example F5 to show shader complexity instead of refresh the page.", !t3 || !t3.hasOwnProperty(he.SuppressBrowserKeys) || t3[he.SuppressBrowserKeys], e3)), this.flags.set(he.IsQualityController, new M(he.IsQualityController, "Is quality controller?", "True if this peer controls stream quality", !t3 || !t3.hasOwnProperty(he.IsQualityController) || t3[he.IsQualityController], e3)), this.flags.set(he.ForceMonoAudio, new M(he.ForceMonoAudio, "Force mono audio", "Force browser to request mono audio in the SDP", !(!t3 || !t3.hasOwnProperty(he.ForceMonoAudio)) && t3[he.ForceMonoAudio], e3)), this.flags.set(he.ForceTURN, new M(he.ForceTURN, "Force TURN", "Only generate TURN/Relayed ICE candidates.", !(!t3 || !t3.hasOwnProperty(he.ForceTURN)) && t3[he.ForceTURN], e3)), this.flags.set(he.AFKDetection, new M(he.AFKDetection, "AFK if idle", "Timeout the experience if user is AFK for a period.", !(!t3 || !t3.hasOwnProperty(he.AFKDetection)) && t3[he.AFKDetection], e3)), this.flags.set(he.MatchViewportResolution, new M(he.MatchViewportResolution, "Match viewport resolution", "Pixel Streaming will be instructed to dynamically resize the video stream to match the size of the video element.", !(!t3 || !t3.hasOwnProperty(he.MatchViewportResolution)) && t3[he.MatchViewportResolution], e3)), this.flags.set(he.HoveringMouseMode, new M(he.HoveringMouseMode, "Control Scheme: Locked Mouse", "Either locked mouse, where the pointer is consumed by the video and locked to it, or hovering mouse, where the mouse is not consumed.", !(!t3 || !t3.hasOwnProperty(he.HoveringMouseMode)) && t3[he.HoveringMouseMode], e3, ((e4, t4) => {
                t4.label = `Control Scheme: ${e4 ? "Hovering" : "Locked"} Mouse`;
              }))), this.flags.set(he.FakeMouseWithTouches, new M(he.FakeMouseWithTouches, "Fake mouse with touches", "A single finger touch is converted into a mouse event. This allows a non-touch application to be controlled partially via a touch device.", !(!t3 || !t3.hasOwnProperty(he.FakeMouseWithTouches)) && t3[he.FakeMouseWithTouches], e3)), this.flags.set(he.KeyboardInput, new M(he.KeyboardInput, "Keyboard input", "If enabled, send keyboard events to streamer", !t3 || !t3.hasOwnProperty(he.KeyboardInput) || t3[he.KeyboardInput], e3)), this.flags.set(he.MouseInput, new M(he.MouseInput, "Mouse input", "If enabled, send mouse events to streamer", !t3 || !t3.hasOwnProperty(he.MouseInput) || t3[he.MouseInput], e3)), this.flags.set(he.TouchInput, new M(he.TouchInput, "Touch input", "If enabled, send touch events to streamer", !t3 || !t3.hasOwnProperty(he.TouchInput) || t3[he.TouchInput], e3)), this.flags.set(he.GamepadInput, new M(he.GamepadInput, "Gamepad input", "If enabled, send gamepad events to streamer", !t3 || !t3.hasOwnProperty(he.GamepadInput) || t3[he.GamepadInput], e3)), this.flags.set(he.XRControllerInput, new M(he.XRControllerInput, "XR controller input", "If enabled, send XR controller events to streamer", !t3 || !t3.hasOwnProperty(he.XRControllerInput) || t3[he.XRControllerInput], e3)), this.flags.set(he.WaitForStreamer, new M(he.WaitForStreamer, "Wait for streamer", "Will continue trying to connect to the first streamer available.", !t3 || !t3.hasOwnProperty(he.WaitForStreamer) || t3[he.WaitForStreamer], e3)), this.flags.set(he.HideUI, new M(he.HideUI, "Hide the UI overlay", "Will hide all UI overlay details", !(!t3 || !t3.hasOwnProperty(he.HideUI)) && t3[he.HideUI], e3)), this.numericParameters.set(ge.AFKTimeoutSecs, new w(ge.AFKTimeoutSecs, "AFK timeout", "The time (in seconds) it takes for the application to time out if AFK timeout is enabled.", 0, null, t3 && t3.hasOwnProperty(ge.AFKTimeoutSecs) ? t3[ge.AFKTimeoutSecs] : 120, e3)), this.numericParameters.set(ge.AFKCountdownSecs, new w(ge.AFKCountdownSecs, "AFK countdown", "The time (in seconds) for a user to respond before the stream is ended after an AFK timeout.", 10, null, 10, e3)), this.numericParameters.set(ge.MaxReconnectAttempts, new w(ge.MaxReconnectAttempts, "Max Reconnects", "Maximum number of reconnects the application will attempt when a streamer disconnects.", 0, 999, t3 && t3.hasOwnProperty(ge.MaxReconnectAttempts) ? t3[ge.MaxReconnectAttempts] : 3, e3)), this.numericParameters.set(ge.MinQP, new w(ge.MinQP, "Min QP", "The lower bound for the quantization parameter (QP) of the encoder. 0 = Best quality, 51 = worst quality.", 0, 51, t3 && t3.hasOwnProperty(ge.MinQP) ? t3[ge.MinQP] : 0, e3)), this.numericParameters.set(ge.MaxQP, new w(ge.MaxQP, "Max QP", "The upper bound for the quantization parameter (QP) of the encoder. 0 = Best quality, 51 = worst quality.", 0, 51, t3 && t3.hasOwnProperty(ge.MaxQP) ? t3[ge.MaxQP] : 51, e3)), this.numericParameters.set(ge.WebRTCFPS, new w(ge.WebRTCFPS, "Max FPS", "The maximum FPS that WebRTC will try to transmit frames at.", 1, 999, t3 && t3.hasOwnProperty(ge.WebRTCFPS) ? t3[ge.WebRTCFPS] : 60, e3)), this.numericParameters.set(ge.WebRTCMinBitrate, new w(ge.WebRTCMinBitrate, "Min Bitrate (kbps)", "The minimum bitrate that WebRTC should use.", 0, 5e5, t3 && t3.hasOwnProperty(ge.WebRTCMinBitrate) ? t3[ge.WebRTCMinBitrate] : 0, e3)), this.numericParameters.set(ge.WebRTCMaxBitrate, new w(ge.WebRTCMaxBitrate, "Max Bitrate (kbps)", "The maximum bitrate that WebRTC should use.", 0, 5e5, t3 && t3.hasOwnProperty(ge.WebRTCMaxBitrate) ? t3[ge.WebRTCMaxBitrate] : 0, e3)), this.numericParameters.set(ge.StreamerAutoJoinInterval, new w(ge.StreamerAutoJoinInterval, "Streamer Auto Join Interval (ms)", "Delay between retries when waiting for an available streamer.", 500, 9e5, t3 && t3.hasOwnProperty(ge.StreamerAutoJoinInterval) ? t3[ge.StreamerAutoJoinInterval] : 3e3, e3));
            }
            _addOnNumericSettingChangedListener(e3, t3) {
              this.numericParameters.has(e3) && this.numericParameters.get(e3).addOnChangedListener(t3);
            }
            _addOnOptionSettingChangedListener(e3, t3) {
              this.optionParameters.has(e3) && this.optionParameters.get(e3).addOnChangedListener(t3);
            }
            getNumericSettingValue(e3) {
              if (this.numericParameters.has(e3)) return this.numericParameters.get(e3).number;
              throw new Error(`There is no numeric setting with the id of ${e3}`);
            }
            getTextSettingValue(e3) {
              if (this.textParameters.has(e3)) return this.textParameters.get(e3).value;
              throw new Error(`There is no numeric setting with the id of ${e3}`);
            }
            setNumericSetting(e3, t3) {
              if (!this.numericParameters.has(e3)) throw new Error(`There is no numeric setting with the id of ${e3}`);
              this.numericParameters.get(e3).number = t3;
            }
            _addOnSettingChangedListener(e3, t3) {
              this.flags.has(e3) && (this.flags.get(e3).onChange = t3);
            }
            _addOnTextSettingChangedListener(e3, t3) {
              this.textParameters.has(e3) && (this.textParameters.get(e3).onChange = t3);
            }
            getSettingOption(e3) {
              return this.optionParameters.get(e3);
            }
            isFlagEnabled(e3) {
              return this.flags.get(e3).flag;
            }
            setFlagEnabled(t3, s3) {
              this.flags.has(t3) ? this.flags.get(t3).flag = s3 : e2.Warning(e2.GetStackTrace(), `Cannot toggle flag called ${t3} - it does not exist in the Config.flags map.`);
            }
            setTextSetting(t3, s3) {
              this.textParameters.has(t3) ? this.textParameters.get(t3).text = s3 : e2.Warning(e2.GetStackTrace(), `Cannot set text setting called ${t3} - it does not exist in the Config.textParameters map.`);
            }
            setOptionSettingOptions(t3, s3) {
              this.optionParameters.has(t3) ? this.optionParameters.get(t3).options = s3 : e2.Warning(e2.GetStackTrace(), `Cannot set text setting called ${t3} - it does not exist in the Config.optionParameters map.`);
            }
            setOptionSettingValue(t3, s3) {
              if (this.optionParameters.has(t3)) {
                const e3 = this.optionParameters.get(t3), n2 = e3.options;
                n2.includes(s3) || (n2.push(s3), e3.options = n2), e3.selected = s3;
              } else e2.Warning(e2.GetStackTrace(), `Cannot set text setting called ${t3} - it does not exist in the Config.enumParameters map.`);
            }
            setFlagLabel(t3, s3) {
              this.flags.has(t3) ? this.flags.get(t3).label = s3 : e2.Warning(e2.GetStackTrace(), `Cannot set label for flag called ${t3} - it does not exist in the Config.flags map.`);
            }
            setSettings(e3) {
              for (const t3 of Object.keys(e3)) ue(t3) ? this.setFlagEnabled(t3, e3[t3]) : me(t3) ? this.setNumericSetting(t3, e3[t3]) : Se(t3) ? this.setTextSetting(t3, e3[t3]) : Ce(t3) && this.setOptionSettingValue(t3, e3[t3]);
            }
            getSettings() {
              const e3 = {};
              for (const [t3, s3] of this.flags.entries()) e3[t3] = s3.flag;
              for (const [t3, s3] of this.numericParameters.entries()) e3[t3] = s3.number;
              for (const [t3, s3] of this.textParameters.entries()) e3[t3] = s3.text;
              for (const [t3, s3] of this.optionParameters.entries()) e3[t3] = s3.selected;
              return e3;
            }
            getFlags() {
              return Array.from(this.flags.values());
            }
            getTextSettings() {
              return Array.from(this.textParameters.values());
            }
            getNumericSettings() {
              return Array.from(this.numericParameters.values());
            }
            getOptionSettings() {
              return Array.from(this.optionParameters.values());
            }
            _registerOnChangeEvents(e3) {
              for (const t3 of this.flags.keys()) {
                const s3 = this.flags.get(t3);
                s3 && (s3.onChangeEmit = (t4) => e3.dispatchEvent(new re({ id: s3.id, type: "flag", value: t4, target: s3 })));
              }
              for (const t3 of this.numericParameters.keys()) {
                const s3 = this.numericParameters.get(t3);
                s3 && (s3.onChangeEmit = (t4) => e3.dispatchEvent(new re({ id: s3.id, type: "number", value: t4, target: s3 })));
              }
              for (const t3 of this.textParameters.keys()) {
                const s3 = this.textParameters.get(t3);
                s3 && (s3.onChangeEmit = (t4) => e3.dispatchEvent(new re({ id: s3.id, type: "text", value: t4, target: s3 })));
              }
              for (const t3 of this.optionParameters.keys()) {
                const s3 = this.optionParameters.get(t3);
                s3 && (s3.onChangeEmit = (t4) => e3.dispatchEvent(new re({ id: s3.id, type: "option", value: t4, target: s3 })));
              }
            }
          }
          var Te;
          !(function(e3) {
            e3[e3.LockedMouse = 0] = "LockedMouse", e3[e3.HoveringMouse = 1] = "HoveringMouse";
          })(Te || (Te = {}));
          class Ee {
            constructor(e3, t3, s3) {
              this.active = false, this.countdownActive = false, this.warnTimer = void 0, this.countDown = 0, this.countDownTimer = void 0, this.config = e3, this.pixelStreaming = t3, this.onDismissAfk = s3, this.onAFKTimedOutCallback = () => {
                console.log("AFK timed out, did you want to override this callback?");
              };
            }
            onAfkClick() {
              clearInterval(this.countDownTimer), (this.active || this.countdownActive) && (this.startAfkWarningTimer(), this.pixelStreaming.dispatchEvent(new L()));
            }
            startAfkWarningTimer() {
              this.config.getNumericSettingValue(ge.AFKTimeoutSecs) > 0 && this.config.isFlagEnabled(he.AFKDetection) ? this.active = true : this.active = false, this.resetAfkWarningTimer();
            }
            stopAfkWarningTimer() {
              this.active = false, this.countdownActive = false, clearTimeout(this.warnTimer), clearInterval(this.countDownTimer);
            }
            pauseAfkWarningTimer() {
              this.active = false;
            }
            resetAfkWarningTimer() {
              this.active && this.config.isFlagEnabled(he.AFKDetection) && (clearTimeout(this.warnTimer), this.warnTimer = setTimeout((() => this.activateAfkEvent()), 1e3 * this.config.getNumericSettingValue(ge.AFKTimeoutSecs)));
            }
            activateAfkEvent() {
              this.pauseAfkWarningTimer(), this.pixelStreaming.dispatchEvent(new P({ countDown: this.countDown, dismissAfk: this.onDismissAfk })), this.countDown = this.config.getNumericSettingValue(ge.AFKCountdownSecs), this.countdownActive = true, this.pixelStreaming.dispatchEvent(new k({ countDown: this.countDown })), this.config.isFlagEnabled(he.HoveringMouseMode) || document.exitPointerLock && document.exitPointerLock(), this.countDownTimer = setInterval((() => {
                this.countDown--, 0 == this.countDown ? (this.pixelStreaming.dispatchEvent(new x()), this.onAFKTimedOutCallback(), e2.Log(e2.GetStackTrace(), "You have been disconnected due to inactivity"), this.stopAfkWarningTimer()) : this.pixelStreaming.dispatchEvent(new k({ countDown: this.countDown }));
              }), 1e3);
            }
          }
          class ye {
            constructor() {
              this.isReceivingFreezeFrame = false;
            }
            getDataChannelInstance() {
              return this;
            }
            createDataChannel(e3, t3, s3) {
              this.peerConnection = e3, this.label = t3, this.datachannelOptions = s3, null == s3 && (this.datachannelOptions = {}, this.datachannelOptions.ordered = true), this.dataChannel = this.peerConnection.createDataChannel(this.label, this.datachannelOptions), this.setupDataChannel();
            }
            setupDataChannel() {
              this.dataChannel.binaryType = "arraybuffer", this.dataChannel.onopen = (e3) => this.handleOnOpen(e3), this.dataChannel.onclose = (e3) => this.handleOnClose(e3), this.dataChannel.onmessage = (e3) => this.handleOnMessage(e3), this.dataChannel.onerror = (e3) => this.handleOnError(e3);
            }
            handleOnOpen(t3) {
              var s3;
              e2.Log(e2.GetStackTrace(), `Data Channel (${this.label}) opened.`, 7), this.onOpen(null === (s3 = this.dataChannel) || void 0 === s3 ? void 0 : s3.label, t3);
            }
            handleOnClose(t3) {
              var s3;
              e2.Log(e2.GetStackTrace(), `Data Channel (${this.label}) closed.`, 7), this.onClose(null === (s3 = this.dataChannel) || void 0 === s3 ? void 0 : s3.label, t3);
            }
            handleOnMessage(t3) {
              e2.Log(e2.GetStackTrace(), `Data Channel (${this.label}) message: ${t3}`, 8);
            }
            handleOnError(t3) {
              var s3;
              e2.Log(e2.GetStackTrace(), `Data Channel (${this.label}) error: ${t3}`, 7), this.onError(null === (s3 = this.dataChannel) || void 0 === s3 ? void 0 : s3.label, t3);
            }
            onOpen(e3, t3) {
            }
            onClose(e3, t3) {
            }
            onError(e3, t3) {
            }
          }
          class Me {
          }
          class we {
          }
          class be {
          }
          class Re {
          }
          class Pe {
          }
          class ke {
          }
          class Le {
          }
          class xe {
            constructor() {
              this.inboundVideoStats = new we(), this.inboundAudioStats = new Me(), this.DataChannelStats = new be(), this.outBoundVideoStats = new Pe(), this.sessionStats = new ke(), this.streamStats = new Le(), this.codecs = /* @__PURE__ */ new Map();
            }
            processStats(t3) {
              this.localCandidates = new Array(), this.remoteCandidates = new Array(), this.candidatePairs = new Array(), t3.forEach(((t4) => {
                switch (t4.type) {
                  case "candidate-pair":
                    this.handleCandidatePair(t4);
                    break;
                  case "certificate":
                  case "media-source":
                  case "media-playout":
                  case "outbound-rtp":
                  case "peer-connection":
                  case "remote-inbound-rtp":
                    break;
                  case "codec":
                    this.handleCodec(t4);
                    break;
                  case "data-channel":
                    this.handleDataChannel(t4);
                    break;
                  case "inbound-rtp":
                    this.handleInBoundRTP(t4);
                    break;
                  case "local-candidate":
                    this.handleLocalCandidate(t4);
                    break;
                  case "remote-candidate":
                    this.handleRemoteCandidate(t4);
                    break;
                  case "remote-outbound-rtp":
                    this.handleRemoteOutBound(t4);
                    break;
                  case "track":
                    this.handleTrack(t4);
                    break;
                  case "transport":
                    this.handleTransport(t4);
                    break;
                  case "stream":
                    this.handleStream(t4);
                    break;
                  default:
                    e2.Error(e2.GetStackTrace(), "unhandled Stat Type"), e2.Log(e2.GetStackTrace(), t4);
                }
              }));
            }
            handleStream(e3) {
              this.streamStats = e3;
            }
            handleCandidatePair(e3) {
              this.candidatePairs.push(e3);
            }
            handleDataChannel(e3) {
              this.DataChannelStats.bytesReceived = e3.bytesReceived, this.DataChannelStats.bytesSent = e3.bytesSent, this.DataChannelStats.dataChannelIdentifier = e3.dataChannelIdentifier, this.DataChannelStats.id = e3.id, this.DataChannelStats.label = e3.label, this.DataChannelStats.messagesReceived = e3.messagesReceived, this.DataChannelStats.messagesSent = e3.messagesSent, this.DataChannelStats.protocol = e3.protocol, this.DataChannelStats.state = e3.state, this.DataChannelStats.timestamp = e3.timestamp;
            }
            handleLocalCandidate(e3) {
              const t3 = new Re();
              t3.label = "local-candidate", t3.address = e3.address, t3.port = e3.port, t3.protocol = e3.protocol, t3.candidateType = e3.candidateType, t3.id = e3.id, t3.relayProtocol = e3.relayProtocol, t3.transportId = e3.transportId, this.localCandidates.push(t3);
            }
            handleRemoteCandidate(e3) {
              const t3 = new Re();
              t3.label = "remote-candidate", t3.address = e3.address, t3.port = e3.port, t3.protocol = e3.protocol, t3.id = e3.id, t3.candidateType = e3.candidateType, t3.relayProtocol = e3.relayProtocol, t3.transportId = e3.transportId, this.remoteCandidates.push(t3);
            }
            handleInBoundRTP(t3) {
              switch (t3.kind) {
                case "video":
                  this.inboundVideoStats = t3, null != this.lastVideoStats && (this.inboundVideoStats.bitrate = 8 * (this.inboundVideoStats.bytesReceived - this.lastVideoStats.bytesReceived) / (this.inboundVideoStats.timestamp - this.lastVideoStats.timestamp), this.inboundVideoStats.bitrate = Math.floor(this.inboundVideoStats.bitrate)), this.lastVideoStats = Object.assign({}, this.inboundVideoStats);
                  break;
                case "audio":
                  this.inboundAudioStats = t3, null != this.lastAudioStats && (this.inboundAudioStats.bitrate = 8 * (this.inboundAudioStats.bytesReceived - this.lastAudioStats.bytesReceived) / (this.inboundAudioStats.timestamp - this.lastAudioStats.timestamp), this.inboundAudioStats.bitrate = Math.floor(this.inboundAudioStats.bitrate)), this.lastAudioStats = Object.assign({}, this.inboundAudioStats);
                  break;
                default:
                  e2.Log(e2.GetStackTrace(), "Kind is not handled");
              }
            }
            handleRemoteOutBound(e3) {
              "video" === e3.kind && (this.outBoundVideoStats.bytesSent = e3.bytesSent, this.outBoundVideoStats.id = e3.id, this.outBoundVideoStats.localId = e3.localId, this.outBoundVideoStats.packetsSent = e3.packetsSent, this.outBoundVideoStats.remoteTimestamp = e3.remoteTimestamp, this.outBoundVideoStats.timestamp = e3.timestamp);
            }
            handleTrack(e3) {
              "track" !== e3.type || "video_label" !== e3.trackIdentifier && "video" !== e3.kind || (this.inboundVideoStats.framesDropped = e3.framesDropped, this.inboundVideoStats.framesReceived = e3.framesReceived, this.inboundVideoStats.frameHeight = e3.frameHeight, this.inboundVideoStats.frameWidth = e3.frameWidth);
            }
            handleTransport(e3) {
              this.transportStats = e3;
            }
            handleCodec(e3) {
              const t3 = e3.id, s3 = `${e3.mimeType.replace("video/", "").replace("audio/", "")}${e3.sdpFmtpLine ? ` ${e3.sdpFmtpLine}` : ""}`;
              this.codecs.set(t3, s3);
            }
            handleSessionStatistics(e3, t3, s3) {
              const n2 = Date.now() - e3;
              this.sessionStats.runTime = new Date(n2).toISOString().substr(11, 8).toString();
              const r2 = null === t3 ? "Not sent yet" : t3 ? "true" : "false";
              this.sessionStats.controlsStreamInput = r2, this.sessionStats.videoEncoderAvgQP = s3;
            }
            isNumber(e3) {
              return "number" == typeof e3 && isFinite(e3);
            }
            getActiveCandidatePair() {
              return this.transportStats ? this.candidatePairs.find(((e3) => e3.id === this.transportStats.selectedCandidatePairId), null) : this.candidatePairs.find(((e3) => e3.selected), null);
            }
          }
          var Ae = n(366);
          class Fe {
            static isVideoTransciever(e3) {
              return this.canTransceiverReceiveVideo(e3) || this.canTransceiverSendVideo(e3);
            }
            static canTransceiverReceiveVideo(e3) {
              return !!e3 && ("sendrecv" === e3.direction || "recvonly" === e3.direction) && e3.receiver && e3.receiver.track && "video" === e3.receiver.track.kind;
            }
            static canTransceiverSendVideo(e3) {
              return !!e3 && ("sendrecv" === e3.direction || "sendonly" === e3.direction) && e3.sender && e3.sender.track && "video" === e3.sender.track.kind;
            }
            static isAudioTransciever(e3) {
              return this.canTransceiverReceiveAudio(e3) || this.canTransceiverSendAudio(e3);
            }
            static canTransceiverReceiveAudio(e3) {
              return !!e3 && ("sendrecv" === e3.direction || "recvonly" === e3.direction) && e3.receiver && e3.receiver.track && "audio" === e3.receiver.track.kind;
            }
            static canTransceiverSendAudio(e3) {
              return !!e3 && ("sendrecv" === e3.direction || "sendonly" === e3.direction) && e3.sender && e3.sender.track && "audio" === e3.sender.track.kind;
            }
          }
          var De, Oe, Ie = function(e3, t3, s3, n2) {
            return new (s3 || (s3 = Promise))((function(r2, i2) {
              function o2(e4) {
                try {
                  l2(n2.next(e4));
                } catch (e5) {
                  i2(e5);
                }
              }
              function a2(e4) {
                try {
                  l2(n2.throw(e4));
                } catch (e5) {
                  i2(e5);
                }
              }
              function l2(e4) {
                var t4;
                e4.done ? r2(e4.value) : (t4 = e4.value, t4 instanceof s3 ? t4 : new s3((function(e5) {
                  e5(t4);
                }))).then(o2, a2);
              }
              l2((n2 = n2.apply(e3, t3 || [])).next());
            }));
          };
          class Ue {
            constructor(e3, t3, s3) {
              this.config = t3, this.createPeerConnection(e3, s3);
            }
            createPeerConnection(t3, s3) {
              this.config.isFlagEnabled(he.ForceTURN) && (t3.iceTransportPolicy = "relay", e2.Log(e2.GetStackTrace(), "Forcing TURN usage by setting ICE Transport Policy in peer connection config.")), this.peerConnection = new RTCPeerConnection(t3), this.peerConnection.onsignalingstatechange = (e3) => this.handleSignalStateChange(e3), this.peerConnection.oniceconnectionstatechange = (e3) => this.handleIceConnectionStateChange(e3), this.peerConnection.onicegatheringstatechange = (e3) => this.handleIceGatheringStateChange(e3), this.peerConnection.ontrack = (e3) => this.handleOnTrack(e3), this.peerConnection.onicecandidate = (e3) => this.handleIceCandidate(e3), this.peerConnection.ondatachannel = (e3) => this.handleDataChannel(e3), this.aggregatedStats = new xe(), this.preferredCodec = s3, this.updateCodecSelection = true;
            }
            createOffer(t3, s3) {
              return Ie(this, void 0, void 0, (function* () {
                e2.Log(e2.GetStackTrace(), "Create Offer", 6);
                const n2 = "localhost" === location.hostname || "127.0.0.1" === location.hostname, r2 = "https:" === location.protocol;
                let i2 = s3.isFlagEnabled(he.UseMic);
                !i2 || n2 || r2 || (i2 = false, e2.Error(e2.GetStackTrace(), "Microphone access in the browser will not work if you are not on HTTPS or localhost. Disabling mic access."), e2.Error(e2.GetStackTrace(), "For testing you can enable HTTP microphone access Chrome by visiting chrome://flags/ and enabling 'unsafely-treat-insecure-origin-as-secure'")), this.setupTransceiversAsync(i2).finally((() => {
                  var e3;
                  null === (e3 = this.peerConnection) || void 0 === e3 || e3.createOffer(t3).then(((e4) => {
                    var t4;
                    this.showTextOverlayConnecting(), e4.sdp = this.mungeSDP(e4.sdp, i2), null === (t4 = this.peerConnection) || void 0 === t4 || t4.setLocalDescription(e4), this.onSendWebRTCOffer(e4);
                  })).catch((() => {
                    this.showTextOverlaySetupFailure();
                  }));
                }));
              }));
            }
            receiveOffer(t3, s3) {
              var n2;
              return Ie(this, void 0, void 0, (function* () {
                e2.Log(e2.GetStackTrace(), "Receive Offer", 6), null === (n2 = this.peerConnection) || void 0 === n2 || n2.setRemoteDescription(t3).then((() => {
                  const n3 = "localhost" === location.hostname || "127.0.0.1" === location.hostname, r2 = "https:" === location.protocol;
                  let i2 = s3.isFlagEnabled(he.UseMic);
                  !i2 || n3 || r2 || (i2 = false, e2.Error(e2.GetStackTrace(), "Microphone access in the browser will not work if you are not on HTTPS or localhost. Disabling mic access."), e2.Error(e2.GetStackTrace(), "For testing you can enable HTTP microphone access Chrome by visiting chrome://flags/ and enabling 'unsafely-treat-insecure-origin-as-secure'")), this.config.setOptionSettingOptions(ve.PreferredCodec, this.fuzzyIntersectUEAndBrowserCodecs(t3)), this.setupTransceiversAsync(i2).finally((() => {
                    var t4;
                    null === (t4 = this.peerConnection) || void 0 === t4 || t4.createAnswer().then(((e3) => {
                      var t5;
                      return e3.sdp = this.mungeSDP(e3.sdp, i2), null === (t5 = this.peerConnection) || void 0 === t5 ? void 0 : t5.setLocalDescription(e3);
                    })).then((() => {
                      var e3;
                      this.onSendWebRTCAnswer(null === (e3 = this.peerConnection) || void 0 === e3 ? void 0 : e3.currentLocalDescription);
                    })).catch((() => {
                      e2.Error(e2.GetStackTrace(), "createAnswer() failed");
                    }));
                  }));
                }));
              }));
            }
            receiveAnswer(e3) {
              var t3;
              null === (t3 = this.peerConnection) || void 0 === t3 || t3.setRemoteDescription(e3), this.config.setOptionSettingOptions(ve.PreferredCodec, this.fuzzyIntersectUEAndBrowserCodecs(e3));
            }
            generateStats() {
              var e3;
              null === (e3 = this.peerConnection) || void 0 === e3 || e3.getStats(null).then(((e4) => {
                this.aggregatedStats.processStats(e4), this.onVideoStats(this.aggregatedStats), this.updateCodecSelection && this.aggregatedStats.inboundVideoStats.codecId && this.config.setOptionSettingValue(ve.PreferredCodec, this.aggregatedStats.codecs.get(this.aggregatedStats.inboundVideoStats.codecId));
              }));
            }
            close() {
              this.peerConnection && (this.peerConnection.close(), this.peerConnection = null);
            }
            mungeSDP(e3, t3) {
              let s3 = e3.replace(/(a=fmtp:\d+ .*level-asymmetry-allowed=.*)\r\n/gm, "$1;x-google-start-bitrate=10000;x-google-max-bitrate=100000\r\n"), n2 = "maxaveragebitrate=510000;";
              return t3 && (n2 += "sprop-maxcapturerate=48000;"), n2 += this.config.isFlagEnabled(he.ForceMonoAudio) ? "stereo=0;" : "stereo=1;", n2 += "useinbandfec=1", s3 = s3.replace("useinbandfec=1", n2), s3;
            }
            handleOnIce(t3) {
              var s3;
              e2.Log(e2.GetStackTrace(), "peerconnection handleOnIce", 6), this.config.isFlagEnabled(he.ForceTURN) && t3.candidate.indexOf("relay") < 0 ? e2.Info(e2.GetStackTrace(), `Dropping candidate because it was not TURN relay. | Type= ${t3.type} | Protocol= ${t3.protocol} | Address=${t3.address} | Port=${t3.port} |`, 6) : null === (s3 = this.peerConnection) || void 0 === s3 || s3.addIceCandidate(t3);
            }
            handleSignalStateChange(t3) {
              e2.Log(e2.GetStackTrace(), "signaling state change: " + t3, 6);
            }
            handleIceConnectionStateChange(t3) {
              e2.Log(e2.GetStackTrace(), "ice connection state change: " + t3, 6), this.onIceConnectionStateChange(t3);
            }
            handleIceGatheringStateChange(t3) {
              e2.Log(e2.GetStackTrace(), "ice gathering state change: " + JSON.stringify(t3), 6);
            }
            handleOnTrack(e3) {
              this.onTrack(e3);
            }
            handleIceCandidate(e3) {
              this.onPeerIceCandidate(e3);
            }
            handleDataChannel(e3) {
              this.onDataChannel(e3);
            }
            onTrack(e3) {
            }
            onIceConnectionStateChange(e3) {
            }
            onPeerIceCandidate(e3) {
            }
            onDataChannel(e3) {
            }
            fuzzyIntersectUEAndBrowserCodecs(e3) {
              const t3 = new Array(), s3 = this.parseAvailableCodecs(e3), n2 = this.config.getSettingOption(ve.PreferredCodec).options;
              for (const e4 of s3) if (n2.includes(e4)) t3.push(e4);
              else {
                const s4 = e4.split(" ")[0];
                for (const e5 of n2) if (e5.includes(s4)) {
                  t3.push(e5);
                  break;
                }
              }
              return t3;
            }
            setupTransceiversAsync(e3) {
              var t3, s3, n2, r2, i2, o2, a2, l2, d2, c2, h2, u2;
              return Ie(this, void 0, void 0, (function* () {
                let g2 = false;
                for (const e4 of null !== (s3 = null === (t3 = this.peerConnection) || void 0 === t3 ? void 0 : t3.getTransceivers()) && void 0 !== s3 ? s3 : []) if (e4 && e4.receiver && e4.receiver.track && "video" === e4.receiver.track.kind) {
                  g2 = true;
                  break;
                }
                if (g2 || null === (n2 = this.peerConnection) || void 0 === n2 || n2.addTransceiver("video", { direction: "recvonly" }), RTCRtpReceiver.getCapabilities && "" != this.preferredCodec) {
                  for (const e4 of null !== (i2 = null === (r2 = this.peerConnection) || void 0 === r2 ? void 0 : r2.getTransceivers()) && void 0 !== i2 ? i2 : []) if (e4 && e4.receiver && e4.receiver.track && "video" === e4.receiver.track.kind && e4.setCodecPreferences) {
                    const t4 = this.preferredCodec.split(" "), s4 = { mimeType: "video/" + t4[0], clockRate: 9e4, sdpFmtpLine: t4[1] ? t4[1] : "" }, n3 = [s4];
                    RTCRtpReceiver.getCapabilities("video").codecs.forEach(((e5) => {
                      (e5.mimeType != s4.mimeType || (null == e5 ? void 0 : e5.sdpFmtpLine) != (null == s4 ? void 0 : s4.sdpFmtpLine)) && n3.push(e5);
                    }));
                    for (const e5 of n3) void 0 !== (null == e5 ? void 0 : e5.sdpFmtpLine) && "" !== e5.sdpFmtpLine || delete e5.sdpFmtpLine;
                    e4.setCodecPreferences(n3);
                  }
                }
                let m2 = false;
                for (const e4 of null !== (a2 = null === (o2 = this.peerConnection) || void 0 === o2 ? void 0 : o2.getTransceivers()) && void 0 !== a2 ? a2 : []) if (e4 && e4.receiver && e4.receiver.track && "audio" === e4.receiver.track.kind) {
                  m2 = true;
                  break;
                }
                if (e3) {
                  const e4 = { video: false, audio: { autoGainControl: false, channelCount: 1, echoCancellation: false, latency: 0, noiseSuppression: false, sampleRate: 48e3, sampleSize: 16, volume: 1 } }, t4 = yield navigator.mediaDevices.getUserMedia(e4);
                  if (t4) if (m2) {
                    for (const e5 of null !== (c2 = null === (d2 = this.peerConnection) || void 0 === d2 ? void 0 : d2.getTransceivers()) && void 0 !== c2 ? c2 : []) if (Fe.canTransceiverReceiveAudio(e5)) for (const s4 of t4.getTracks()) s4.kind && "audio" == s4.kind && (e5.sender.replaceTrack(s4), e5.direction = "sendrecv");
                  } else for (const e5 of t4.getTracks()) e5.kind && "audio" == e5.kind && (null === (h2 = this.peerConnection) || void 0 === h2 || h2.addTransceiver(e5, { direction: "sendrecv" }));
                  else m2 || null === (u2 = this.peerConnection) || void 0 === u2 || u2.addTransceiver("audio", { direction: "recvonly" });
                } else m2 || null === (l2 = this.peerConnection) || void 0 === l2 || l2.addTransceiver("audio", { direction: "recvonly" });
              }));
            }
            onVideoStats(e3) {
            }
            onSendWebRTCOffer(e3) {
            }
            onSendWebRTCAnswer(e3) {
            }
            showTextOverlayConnecting() {
            }
            showTextOverlaySetupFailure() {
            }
            parseAvailableCodecs(e3) {
              if (!RTCRtpReceiver.getCapabilities) return ["Only available on Chrome"];
              const t3 = [], s3 = (0, Ae.splitSections)(e3.sdp);
              return s3.shift(), s3.forEach(((e4) => {
                const { codecs: s4 } = (0, Ae.parseRtpParameters)(e4), n2 = /(VP\d|H26\d|AV1).*/;
                s4.forEach(((e5) => {
                  const s5 = e5.name + " " + Object.keys(e5.parameters || {}).map(((t4) => t4 + "=" + e5.parameters[t4])).join(";");
                  if (null !== n2.exec(s5)) {
                    "VP9" == e5.name && (e5.parameters = { "profile-id": "0" });
                    const s6 = e5.name + " " + Object.keys(e5.parameters || {}).map(((t4) => t4 + "=" + e5.parameters[t4])).join(";");
                    t3.push(s6);
                  }
                }));
              })), t3;
            }
          }
          class Ge {
            constructor() {
              this.PixelStreamingSettings = new Be(), this.EncoderSettings = new ze(), this.WebRTCSettings = new _e();
            }
            ueCompatible() {
              null != this.WebRTCSettings.MaxFPS && (this.WebRTCSettings.FPS = this.WebRTCSettings.MaxFPS);
            }
          }
          class Be {
          }
          class ze {
          }
          class _e {
          }
          class He {
            constructor() {
              this.ReceiptTimeMs = null, this.TransmissionTimeMs = null, this.PreCaptureTimeMs = null, this.PostCaptureTimeMs = null, this.PreEncodeTimeMs = null, this.PostEncodeTimeMs = null, this.EncodeMs = null, this.CaptureToSendMs = null, this.testStartTimeMs = 0, this.browserReceiptTimeMs = 0, this.latencyExcludingDecode = 0, this.testDuration = 0, this.networkLatency = 0, this.browserSendLatency = 0, this.frameDisplayDeltaTimeMs = 0, this.endToEndLatency = 0, this.encodeLatency = 0;
            }
            setFrameDisplayDeltaTime(e3) {
              0 == this.frameDisplayDeltaTimeMs && (this.frameDisplayDeltaTimeMs = Math.round(e3));
            }
            processFields() {
              null != this.EncodeMs || null == this.PreEncodeTimeMs && null == this.PostEncodeTimeMs || (e2.Log(e2.GetStackTrace(), `Setting Encode Ms 
 ${this.PostEncodeTimeMs} 
 ${this.PreEncodeTimeMs}`, 6), this.EncodeMs = this.PostEncodeTimeMs - this.PreEncodeTimeMs), null != this.CaptureToSendMs || null == this.PreCaptureTimeMs && null == this.PostCaptureTimeMs || (e2.Log(e2.GetStackTrace(), `Setting CaptureToSendMs Ms 
 ${this.PostCaptureTimeMs} 
 ${this.PreCaptureTimeMs}`, 6), this.CaptureToSendMs = this.PostCaptureTimeMs - this.PreCaptureTimeMs);
            }
          }
          class Ve {
            static setExtensionFromBytes(t3, s3) {
              s3.receiving || (s3.mimetype = "", s3.extension = "", s3.receiving = true, s3.valid = false, s3.chunks = 0, s3.data = [], s3.timestampStart = (/* @__PURE__ */ new Date()).getTime(), e2.Log(e2.GetStackTrace(), "Received first chunk of file", 6));
              const n2 = new TextDecoder("utf-16").decode(t3.slice(1));
              e2.Log(e2.GetStackTrace(), n2, 6), s3.extension = n2;
            }
            static setMimeTypeFromBytes(t3, s3) {
              s3.receiving || (s3.mimetype = "", s3.extension = "", s3.receiving = true, s3.valid = false, s3.chunks = 0, s3.data = [], s3.timestampStart = (/* @__PURE__ */ new Date()).getTime(), e2.Log(e2.GetStackTrace(), "Received first chunk of file", 6));
              const n2 = new TextDecoder("utf-16").decode(t3.slice(1));
              e2.Log(e2.GetStackTrace(), n2, 6), s3.mimetype = n2;
            }
            static setContentsFromBytes(t3, s3) {
              if (!s3.receiving) return;
              s3.chunks = Math.ceil(new DataView(t3.slice(1, 5).buffer).getInt32(0, true) / 16379);
              const n2 = t3.slice(5);
              if (s3.data.push(n2), e2.Log(e2.GetStackTrace(), `Received file chunk: ${s3.data.length}/${s3.chunks}`, 6), s3.data.length === s3.chunks) {
                s3.receiving = false, s3.valid = true, e2.Log(e2.GetStackTrace(), "Received complete file", 6);
                const t4 = (/* @__PURE__ */ new Date()).getTime() - s3.timestampStart, n3 = Math.round(16384 * s3.chunks / t4);
                e2.Log(e2.GetStackTrace(), `Average transfer bitrate: ${n3}kb/s over ${t4 / 1e3} seconds`, 6);
                const r2 = new Blob(s3.data, { type: s3.mimetype }), i2 = document.createElement("a");
                i2.setAttribute("href", URL.createObjectURL(r2)), i2.setAttribute("download", `transfer.${s3.extension}`), document.body.append(i2), i2.remove();
              } else s3.data.length > s3.chunks && (s3.receiving = false, e2.Error(e2.GetStackTrace(), `Received bigger file than advertised: ${s3.data.length}/${s3.chunks}`));
            }
          }
          class We {
            constructor() {
              this.mimetype = "", this.extension = "", this.receiving = false, this.chunks = 0, this.data = [], this.valid = false;
            }
          }
          class Ne {
          }
          Ne.mainButton = 0, Ne.auxiliaryButton = 1, Ne.secondaryButton = 2, Ne.fourthButton = 3, Ne.fifthButton = 4;
          class Ke {
          }
          Ke.primaryButton = 1, Ke.secondaryButton = 2, Ke.auxiliaryButton = 4, Ke.fourthButton = 8, Ke.fifthButton = 16;
          class Qe {
            constructor() {
              this.unregisterCallbacks = [];
            }
            addUnregisterCallback(e3) {
              this.unregisterCallbacks.push(e3);
            }
            unregisterAll() {
              for (const e3 of this.unregisterCallbacks) e3();
              this.unregisterCallbacks = [];
            }
          }
          class $e {
            constructor(e3, t3, s3) {
              this.touchEventListenerTracker = new Qe(), this.toStreamerMessagesProvider = e3, this.videoElementProvider = t3, this.coordinateConverter = s3;
              const n2 = (e4) => this.onTouchStart(e4), r2 = (e4) => this.onTouchEnd(e4), i2 = (e4) => this.onTouchMove(e4);
              document.addEventListener("touchstart", n2, { passive: false }), document.addEventListener("touchend", r2, { passive: false }), document.addEventListener("touchmove", i2, { passive: false }), this.touchEventListenerTracker.addUnregisterCallback((() => document.removeEventListener("touchstart", n2))), this.touchEventListenerTracker.addUnregisterCallback((() => document.removeEventListener("touchend", r2))), this.touchEventListenerTracker.addUnregisterCallback((() => document.removeEventListener("touchmove", i2)));
            }
            unregisterTouchEvents() {
              this.touchEventListenerTracker.unregisterAll();
            }
            setVideoElementParentClientRect(e3) {
              this.videoElementParentClientRect = e3;
            }
            onTouchStart(e3) {
              if (this.videoElementProvider.isVideoReady() && e3.target === this.videoElementProvider.getVideoElement()) {
                if (null == this.fakeTouchFinger) {
                  const t3 = e3.changedTouches[0];
                  this.fakeTouchFinger = new qe(t3.identifier, t3.clientX - this.videoElementParentClientRect.left, t3.clientY - this.videoElementParentClientRect.top);
                  const s3 = this.videoElementProvider.getVideoParentElement(), n2 = new MouseEvent("mouseenter", t3);
                  s3.dispatchEvent(n2);
                  const r2 = this.coordinateConverter.normalizeAndQuantizeUnsigned(this.fakeTouchFinger.x, this.fakeTouchFinger.y);
                  this.toStreamerMessagesProvider.toStreamerHandlers.get("MouseDown")([Ne.mainButton, r2.x, r2.y]);
                }
                e3.preventDefault();
              }
            }
            onTouchEnd(e3) {
              if (!this.videoElementProvider.isVideoReady() || null == this.fakeTouchFinger) return;
              const t3 = this.videoElementProvider.getVideoParentElement(), s3 = this.toStreamerMessagesProvider.toStreamerHandlers;
              for (let n2 = 0; n2 < e3.changedTouches.length; n2++) {
                const r2 = e3.changedTouches[n2];
                if (r2.identifier === this.fakeTouchFinger.id) {
                  const e4 = r2.clientX - this.videoElementParentClientRect.left, n3 = r2.clientY - this.videoElementParentClientRect.top, i2 = this.coordinateConverter.normalizeAndQuantizeUnsigned(e4, n3);
                  s3.get("MouseUp")([Ne.mainButton, i2.x, i2.y]);
                  const o2 = new MouseEvent("mouseleave", r2);
                  t3.dispatchEvent(o2), this.fakeTouchFinger = null;
                  break;
                }
              }
              e3.preventDefault();
            }
            onTouchMove(e3) {
              if (!this.videoElementProvider.isVideoReady() || null == this.fakeTouchFinger) return;
              const t3 = this.toStreamerMessagesProvider.toStreamerHandlers;
              for (let s3 = 0; s3 < e3.touches.length; s3++) {
                const n2 = e3.touches[s3];
                if (n2.identifier === this.fakeTouchFinger.id) {
                  const e4 = n2.clientX - this.videoElementParentClientRect.left, s4 = n2.clientY - this.videoElementParentClientRect.top, r2 = this.coordinateConverter.normalizeAndQuantizeUnsigned(e4, s4), i2 = this.coordinateConverter.normalizeAndQuantizeSigned(e4 - this.fakeTouchFinger.x, s4 - this.fakeTouchFinger.y);
                  t3.get("MouseMove")([r2.x, r2.y, i2.x, i2.y]), this.fakeTouchFinger.x = e4, this.fakeTouchFinger.y = s4;
                  break;
                }
              }
              e3.preventDefault();
            }
          }
          class qe {
            constructor(e3, t3, s3) {
              this.id = e3, this.x = t3, this.y = s3;
            }
          }
          class Xe {
          }
          Xe.backSpace = 8, Xe.shift = 16, Xe.control = 17, Xe.alt = 18, Xe.rightShift = 253, Xe.rightControl = 254, Xe.rightAlt = 255;
          class je {
            constructor(e3, t3, s3) {
              this.keyboardEventListenerTracker = new Qe(), this.CodeToKeyCode = { Escape: 27, Digit0: 48, Digit1: 49, Digit2: 50, Digit3: 51, Digit4: 52, Digit5: 53, Digit6: 54, Digit7: 55, Digit8: 56, Digit9: 57, Minus: 173, Equal: 187, Backspace: 8, Tab: 9, KeyQ: 81, KeyW: 87, KeyE: 69, KeyR: 82, KeyT: 84, KeyY: 89, KeyU: 85, KeyI: 73, KeyO: 79, KeyP: 80, BracketLeft: 219, BracketRight: 221, Enter: 13, ControlLeft: 17, KeyA: 65, KeyS: 83, KeyD: 68, KeyF: 70, KeyG: 71, KeyH: 72, KeyJ: 74, KeyK: 75, KeyL: 76, Semicolon: 186, Quote: 222, Backquote: 192, ShiftLeft: 16, Backslash: 220, KeyZ: 90, KeyX: 88, KeyC: 67, KeyV: 86, KeyB: 66, KeyN: 78, KeyM: 77, Comma: 188, Period: 190, Slash: 191, ShiftRight: 253, AltLeft: 18, Space: 32, CapsLock: 20, F1: 112, F2: 113, F3: 114, F4: 115, F5: 116, F6: 117, F7: 118, F8: 119, F9: 120, F10: 121, F11: 122, F12: 123, Pause: 19, ScrollLock: 145, NumpadDivide: 111, NumpadMultiply: 106, NumpadSubtract: 109, NumpadAdd: 107, NumpadDecimal: 110, Numpad9: 105, Numpad8: 104, Numpad7: 103, Numpad6: 102, Numpad5: 101, Numpad4: 100, Numpad3: 99, Numpad2: 98, Numpad1: 97, Numpad0: 96, NumLock: 144, ControlRight: 254, AltRight: 255, Home: 36, End: 35, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, ArrowDown: 40, PageUp: 33, PageDown: 34, Insert: 45, Delete: 46, ContextMenu: 93 }, this.toStreamerMessagesProvider = e3, this.config = t3, this.activeKeysProvider = s3;
            }
            registerKeyBoardEvents() {
              const e3 = (e4) => this.handleOnCompositionEnd(e4), t3 = (e4) => this.handleOnKeyDown(e4), s3 = (e4) => this.handleOnKeyUp(e4), n2 = (e4) => this.handleOnKeyPress(e4);
              document.addEventListener("compositionend", e3), document.addEventListener("keydown", t3), document.addEventListener("keyup", s3), document.addEventListener("keypress", n2), this.keyboardEventListenerTracker.addUnregisterCallback((() => document.removeEventListener("compositionend", e3))), this.keyboardEventListenerTracker.addUnregisterCallback((() => document.removeEventListener("keydown", t3))), this.keyboardEventListenerTracker.addUnregisterCallback((() => document.removeEventListener("keyup", s3))), this.keyboardEventListenerTracker.addUnregisterCallback((() => document.removeEventListener("keypress", n2)));
            }
            unregisterKeyBoardEvents() {
              this.keyboardEventListenerTracker.unregisterAll();
            }
            handleOnKeyDown(t3) {
              const s3 = this.getKeycode(t3);
              s3 && 229 !== s3 && (e2.Log(e2.GetStackTrace(), `key down ${s3}, repeat = ${t3.repeat}`, 6), this.toStreamerMessagesProvider.toStreamerHandlers.get("KeyDown")([this.getKeycode(t3), t3.repeat ? 1 : 0]), this.activeKeysProvider.getActiveKeys().push(s3), s3 === Xe.backSpace && document.dispatchEvent(new KeyboardEvent("keypress", { charCode: Xe.backSpace })), this.config.isFlagEnabled(he.SuppressBrowserKeys) && this.isKeyCodeBrowserKey(s3) && t3.preventDefault());
            }
            handleOnKeyUp(t3) {
              const s3 = this.getKeycode(t3);
              s3 && (e2.Log(e2.GetStackTrace(), `key up ${s3}`, 6), this.toStreamerMessagesProvider.toStreamerHandlers.get("KeyUp")([s3]), this.config.isFlagEnabled(he.SuppressBrowserKeys) && this.isKeyCodeBrowserKey(s3) && t3.preventDefault());
            }
            handleOnKeyPress(t3) {
              if (!("charCode" in t3)) return void e2.Warning(e2.GetStackTrace(), "KeyboardEvent.charCode is deprecated in this browser, cannot send key press.");
              const s3 = t3.charCode;
              e2.Log(e2.GetStackTrace(), `key press ${s3}`, 6), this.toStreamerMessagesProvider.toStreamerHandlers.get("KeyPress")([s3]);
            }
            handleOnCompositionEnd(e3) {
              e3.data && e3.data.length && e3.data.split("").forEach(((e4) => {
                this.handleOnKeyDown(new KeyboardEvent("keydown", { keyCode: e4.toUpperCase().charCodeAt(0), charCode: e4.charCodeAt(0) })), this.handleOnKeyPress(new KeyboardEvent("keypress", { keyCode: e4.toUpperCase().charCodeAt(0), charCode: e4.charCodeAt(0) })), this.handleOnKeyUp(new KeyboardEvent("keyup", { keyCode: e4.toUpperCase().charCodeAt(0), charCode: e4.charCodeAt(0) }));
              }));
            }
            getKeycode(t3) {
              if (!("keyCode" in t3)) {
                const s3 = t3;
                return s3.code in this.CodeToKeyCode ? this.CodeToKeyCode[s3.code] : (e2.Warning(e2.GetStackTrace(), `Keyboard code of ${s3.code} is not supported in our mapping, ignoring this key.`), null);
              }
              return t3.keyCode === Xe.shift && "ShiftRight" === t3.code ? Xe.rightShift : t3.keyCode === Xe.control && "ControlRight" === t3.code ? Xe.rightControl : t3.keyCode === Xe.alt && "AltRight" === t3.code ? Xe.rightAlt : t3.keyCode;
            }
            isKeyCodeBrowserKey(e3) {
              return e3 >= 112 && e3 <= 123 || 9 === e3;
            }
          }
          class Je {
            constructor(e3, t3, s3) {
              this.x = 0, this.y = 0, this.updateMouseMovePositionEvent = (e4) => {
                this.updateMouseMovePosition(e4);
              }, this.mouseEventListenerTracker = new Qe(), this.videoElementProvider = e3, this.mouseController = t3, this.activeKeysProvider = s3;
              const n2 = this.videoElementProvider.getVideoParentElement();
              this.x = n2.getBoundingClientRect().width / 2, this.y = n2.getBoundingClientRect().height / 2, this.coord = this.mouseController.coordinateConverter.normalizeAndQuantizeUnsigned(this.x, this.y);
            }
            unregisterMouseEvents() {
              this.mouseEventListenerTracker.unregisterAll();
            }
            lockStateChange() {
              const t3 = this.videoElementProvider.getVideoParentElement(), s3 = this.mouseController.toStreamerMessagesProvider.toStreamerHandlers;
              if (document.pointerLockElement === t3 || document.mozPointerLockElement === t3) e2.Log(e2.GetStackTrace(), "Pointer locked", 6), document.addEventListener("mousemove", this.updateMouseMovePositionEvent, false), this.mouseEventListenerTracker.addUnregisterCallback((() => document.removeEventListener("mousemove", this.updateMouseMovePositionEvent, false)));
              else {
                e2.Log(e2.GetStackTrace(), "The pointer lock status is now unlocked", 6), document.removeEventListener("mousemove", this.updateMouseMovePositionEvent, false);
                let t4 = this.activeKeysProvider.getActiveKeys();
                const n2 = new Set(t4), r2 = [];
                n2.forEach(((e3) => {
                  r2[e3];
                })), r2.forEach(((e3) => {
                  s3.get("KeyUp")([e3]);
                })), t4 = [];
              }
            }
            updateMouseMovePosition(e3) {
              if (!this.videoElementProvider.isVideoReady()) return;
              const t3 = this.mouseController.toStreamerMessagesProvider.toStreamerHandlers, s3 = this.videoElementProvider.getVideoParentElement().clientWidth, n2 = this.videoElementProvider.getVideoParentElement().clientHeight;
              this.x += e3.movementX, this.y += e3.movementY, this.x > s3 && (this.x -= s3), this.y > n2 && (this.y -= n2), this.x < 0 && (this.x = s3 + this.x), this.y < 0 && (this.y = n2 - this.y), this.coord = this.mouseController.coordinateConverter.normalizeAndQuantizeUnsigned(this.x, this.y);
              const r2 = this.mouseController.coordinateConverter.normalizeAndQuantizeSigned(e3.movementX, e3.movementY);
              t3.get("MouseMove")([this.coord.x, this.coord.y, r2.x, r2.y]);
            }
            handleMouseDown(e3) {
              this.videoElementProvider.isVideoReady() && this.mouseController.toStreamerMessagesProvider.toStreamerHandlers.get("MouseDown")([e3.button, this.coord.x, this.coord.y]);
            }
            handleMouseUp(e3) {
              this.videoElementProvider.isVideoReady() && this.mouseController.toStreamerMessagesProvider.toStreamerHandlers.get("MouseUp")([e3.button, this.coord.x, this.coord.y]);
            }
            handleMouseWheel(e3) {
              this.videoElementProvider.isVideoReady() && this.mouseController.toStreamerMessagesProvider.toStreamerHandlers.get("MouseWheel")([e3.wheelDelta, this.coord.x, this.coord.y]);
            }
            handleMouseDouble(e3) {
              this.videoElementProvider.isVideoReady() && this.mouseController.toStreamerMessagesProvider.toStreamerHandlers.get("MouseDouble")([e3.button, this.coord.x, this.coord.y]);
            }
            handlePressMouseButtons(e3) {
              this.videoElementProvider.isVideoReady() && this.mouseController.pressMouseButtons(e3.buttons, this.x, this.y);
            }
            handleReleaseMouseButtons(e3) {
              this.videoElementProvider.isVideoReady() && this.mouseController.releaseMouseButtons(e3.buttons, this.x, this.y);
            }
          }
          class Ye {
            constructor(e3) {
              this.mouseController = e3;
            }
            unregisterMouseEvents() {
            }
            updateMouseMovePosition(t3) {
              if (!this.mouseController.videoElementProvider.isVideoReady()) return;
              e2.Log(e2.GetStackTrace(), "MouseMove", 6);
              const s3 = this.mouseController.coordinateConverter.normalizeAndQuantizeUnsigned(t3.offsetX, t3.offsetY), n2 = this.mouseController.coordinateConverter.normalizeAndQuantizeSigned(t3.movementX, t3.movementY);
              this.mouseController.toStreamerMessagesProvider.toStreamerHandlers.get("MouseMove")([s3.x, s3.y, n2.x, n2.y]), t3.preventDefault();
            }
            handleMouseDown(t3) {
              if (!this.mouseController.videoElementProvider.isVideoReady()) return;
              e2.Log(e2.GetStackTrace(), "onMouse Down", 6);
              const s3 = this.mouseController.coordinateConverter.normalizeAndQuantizeUnsigned(t3.offsetX, t3.offsetY);
              this.mouseController.toStreamerMessagesProvider.toStreamerHandlers.get("MouseDown")([t3.button, s3.x, s3.y]), t3.preventDefault();
            }
            handleMouseUp(t3) {
              if (!this.mouseController.videoElementProvider.isVideoReady()) return;
              e2.Log(e2.GetStackTrace(), "onMouse Up", 6);
              const s3 = this.mouseController.coordinateConverter.normalizeAndQuantizeUnsigned(t3.offsetX, t3.offsetY);
              this.mouseController.toStreamerMessagesProvider.toStreamerHandlers.get("MouseUp")([t3.button, s3.x, s3.y]), t3.preventDefault();
            }
            handleContextMenu(e3) {
              this.mouseController.videoElementProvider.isVideoReady() && e3.preventDefault();
            }
            handleMouseWheel(e3) {
              if (!this.mouseController.videoElementProvider.isVideoReady()) return;
              const t3 = this.mouseController.coordinateConverter.normalizeAndQuantizeUnsigned(e3.offsetX, e3.offsetY);
              this.mouseController.toStreamerMessagesProvider.toStreamerHandlers.get("MouseWheel")([e3.wheelDelta, t3.x, t3.y]), e3.preventDefault();
            }
            handleMouseDouble(e3) {
              if (!this.mouseController.videoElementProvider.isVideoReady()) return;
              const t3 = this.mouseController.coordinateConverter.normalizeAndQuantizeUnsigned(e3.offsetX, e3.offsetY);
              this.mouseController.toStreamerMessagesProvider.toStreamerHandlers.get("MouseDouble")([e3.button, t3.x, t3.y]);
            }
            handlePressMouseButtons(t3) {
              this.mouseController.videoElementProvider.isVideoReady() && (e2.Log(e2.GetStackTrace(), "onMouse press", 6), this.mouseController.pressMouseButtons(t3.buttons, t3.offsetX, t3.offsetY));
            }
            handleReleaseMouseButtons(t3) {
              this.mouseController.videoElementProvider.isVideoReady() && (e2.Log(e2.GetStackTrace(), "onMouse release", 6), this.mouseController.releaseMouseButtons(t3.buttons, t3.offsetX, t3.offsetY));
            }
          }
          class Ze {
            constructor(e3, t3, s3, n2) {
              this.mouseEventListenerTracker = new Qe(), this.toStreamerMessagesProvider = e3, this.coordinateConverter = s3, this.videoElementProvider = t3, this.activeKeysProvider = n2, this.registerMouseEnterAndLeaveEvents();
            }
            unregisterMouseEvents() {
              this.mouseEventListenerTracker.unregisterAll();
            }
            registerLockedMouseEvents(e3) {
              const t3 = this.videoElementProvider.getVideoParentElement(), s3 = new Je(this.videoElementProvider, e3, this.activeKeysProvider);
              if (t3.requestPointerLock = t3.requestPointerLock || t3.mozRequestPointerLock, document.exitPointerLock = document.exitPointerLock || document.mozExitPointerLock, t3.requestPointerLock) {
                const e4 = () => {
                  t3.requestPointerLock();
                };
                t3.addEventListener("click", e4), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("click", e4)));
              }
              const n2 = () => s3.lockStateChange();
              document.addEventListener("pointerlockchange", n2, false), document.addEventListener("mozpointerlockchange", n2, false), this.mouseEventListenerTracker.addUnregisterCallback((() => document.removeEventListener("pointerlockchange", n2, false))), this.mouseEventListenerTracker.addUnregisterCallback((() => document.removeEventListener("mozpointerlockchange", n2, false)));
              const r2 = (e4) => s3.handleMouseDown(e4), i2 = (e4) => s3.handleMouseUp(e4), o2 = (e4) => s3.handleMouseWheel(e4), a2 = (e4) => s3.handleMouseDouble(e4);
              t3.addEventListener("mousedown", r2), t3.addEventListener("mouseup", i2), t3.addEventListener("wheel", o2), t3.addEventListener("dblclick", a2), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("mousedown", r2))), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("mouseup", i2))), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("wheel", o2))), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("dblclick", a2))), this.mouseEventListenerTracker.addUnregisterCallback((() => s3.unregisterMouseEvents())), this.mouseEventListenerTracker.addUnregisterCallback((() => {
                !document.exitPointerLock || document.pointerLockElement !== t3 && document.mozPointerLockElement !== t3 || document.exitPointerLock();
              }));
            }
            registerHoveringMouseEvents(e3) {
              const t3 = this.videoElementProvider.getVideoParentElement(), s3 = new Ye(e3), n2 = (e4) => s3.updateMouseMovePosition(e4), r2 = (e4) => s3.handleMouseDown(e4), i2 = (e4) => s3.handleMouseUp(e4), o2 = (e4) => s3.handleContextMenu(e4), a2 = (e4) => s3.handleMouseWheel(e4), l2 = (e4) => s3.handleMouseDouble(e4);
              t3.addEventListener("mousemove", n2), t3.addEventListener("mousedown", r2), t3.addEventListener("mouseup", i2), t3.addEventListener("contextmenu", o2), t3.addEventListener("wheel", a2), t3.addEventListener("dblclick", l2), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("mousemove", n2))), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("mousedown", r2))), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("mouseup", i2))), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("contextmenu", o2))), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("wheel", a2))), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("dblclick", l2))), this.mouseEventListenerTracker.addUnregisterCallback((() => s3.unregisterMouseEvents()));
            }
            registerMouseEnterAndLeaveEvents() {
              const t3 = this.videoElementProvider.getVideoParentElement(), s3 = (t4) => {
                this.videoElementProvider.isVideoReady() && (e2.Log(e2.GetStackTrace(), "Mouse Entered", 6), this.sendMouseEnter(), this.pressMouseButtons(t4.buttons, t4.x, t4.y));
              }, n2 = (t4) => {
                this.videoElementProvider.isVideoReady() && (e2.Log(e2.GetStackTrace(), "Mouse Left", 6), this.sendMouseLeave(), this.releaseMouseButtons(t4.buttons, t4.x, t4.y));
              };
              t3.addEventListener("mouseenter", s3), t3.addEventListener("mouseleave", n2), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("mouseenter", s3))), this.mouseEventListenerTracker.addUnregisterCallback((() => t3.removeEventListener("mouseleave", n2)));
            }
            releaseMouseButtons(e3, t3, s3) {
              const n2 = this.coordinateConverter.normalizeAndQuantizeUnsigned(t3, s3);
              e3 & Ke.primaryButton && this.sendMouseUp(Ne.mainButton, n2.x, n2.y), e3 & Ke.secondaryButton && this.sendMouseUp(Ne.secondaryButton, n2.x, n2.y), e3 & Ke.auxiliaryButton && this.sendMouseUp(Ne.auxiliaryButton, n2.x, n2.y), e3 & Ke.fourthButton && this.sendMouseUp(Ne.fourthButton, n2.x, n2.y), e3 & Ke.fifthButton && this.sendMouseUp(Ne.fifthButton, n2.x, n2.y);
            }
            pressMouseButtons(e3, t3, s3) {
              if (!this.videoElementProvider.isVideoReady()) return;
              const n2 = this.coordinateConverter.normalizeAndQuantizeUnsigned(t3, s3);
              e3 & Ke.primaryButton && this.sendMouseDown(Ne.mainButton, n2.x, n2.y), e3 & Ke.secondaryButton && this.sendMouseDown(Ne.secondaryButton, n2.x, n2.y), e3 & Ke.auxiliaryButton && this.sendMouseDown(Ne.auxiliaryButton, n2.x, n2.y), e3 & Ke.fourthButton && this.sendMouseDown(Ne.fourthButton, n2.x, n2.y), e3 & Ke.fifthButton && this.sendMouseDown(Ne.fifthButton, n2.x, n2.y);
            }
            sendMouseEnter() {
              this.videoElementProvider.isVideoReady() && this.toStreamerMessagesProvider.toStreamerHandlers.get("MouseEnter")();
            }
            sendMouseLeave() {
              this.videoElementProvider.isVideoReady() && this.toStreamerMessagesProvider.toStreamerHandlers.get("MouseLeave")();
            }
            sendMouseDown(t3, s3, n2) {
              this.videoElementProvider.isVideoReady() && (e2.Log(e2.GetStackTrace(), `mouse button ${t3} down at (${s3}, ${n2})`, 6), this.toStreamerMessagesProvider.toStreamerHandlers.get("MouseDown")([t3, s3, n2]));
            }
            sendMouseUp(t3, s3, n2) {
              if (!this.videoElementProvider.isVideoReady()) return;
              e2.Log(e2.GetStackTrace(), `mouse button ${t3} up at (${s3}, ${n2})`, 6);
              const r2 = this.coordinateConverter.normalizeAndQuantizeUnsigned(s3, n2);
              this.toStreamerMessagesProvider.toStreamerHandlers.get("MouseUp")([t3, r2.x, r2.y]);
            }
          }
          class et {
            constructor(t3, s3, n2) {
              this.fingers = [9, 8, 7, 6, 5, 4, 3, 2, 1, 0], this.fingerIds = /* @__PURE__ */ new Map(), this.maxByteValue = 255, this.touchEventListenerTracker = new Qe(), this.toStreamerMessagesProvider = t3, this.videoElementProvider = s3, this.coordinateConverter = n2, this.videoElementParent = s3.getVideoElement();
              const r2 = (e3) => this.onTouchStart(e3), i2 = (e3) => this.onTouchEnd(e3), o2 = (e3) => this.onTouchMove(e3);
              this.videoElementParent.addEventListener("touchstart", r2), this.videoElementParent.addEventListener("touchend", i2), this.videoElementParent.addEventListener("touchmove", o2), this.touchEventListenerTracker.addUnregisterCallback((() => this.videoElementParent.removeEventListener("touchstart", r2))), this.touchEventListenerTracker.addUnregisterCallback((() => this.videoElementParent.removeEventListener("touchend", i2))), this.touchEventListenerTracker.addUnregisterCallback((() => this.videoElementParent.removeEventListener("touchmove", o2))), e2.Log(e2.GetStackTrace(), "Touch Events Registered", 6);
              const a2 = (e3) => {
                e3.preventDefault();
              };
              document.addEventListener("touchmove", a2), this.touchEventListenerTracker.addUnregisterCallback((() => document.removeEventListener("touchmove", a2)));
            }
            unregisterTouchEvents() {
              this.touchEventListenerTracker.unregisterAll();
            }
            rememberTouch(t3) {
              const s3 = this.fingers.pop();
              void 0 === s3 && e2.Log(e2.GetStackTrace(), "exhausted touch identifiers", 6), this.fingerIds.set(t3.identifier, s3);
            }
            forgetTouch(e3) {
              this.fingers.push(this.fingerIds.get(e3.identifier)), this.fingers.sort((function(e4, t3) {
                return t3 - e4;
              })), this.fingerIds.delete(e3.identifier);
            }
            onTouchStart(t3) {
              if (this.videoElementProvider.isVideoReady()) {
                for (let e3 = 0; e3 < t3.changedTouches.length; e3++) this.rememberTouch(t3.changedTouches[e3]);
                e2.Log(e2.GetStackTrace(), "touch start", 6), this.emitTouchData("TouchStart", t3.changedTouches), t3.preventDefault();
              }
            }
            onTouchEnd(t3) {
              if (this.videoElementProvider.isVideoReady()) {
                e2.Log(e2.GetStackTrace(), "touch end", 6), this.emitTouchData("TouchEnd", t3.changedTouches);
                for (let e3 = 0; e3 < t3.changedTouches.length; e3++) this.forgetTouch(t3.changedTouches[e3]);
                t3.preventDefault();
              }
            }
            onTouchMove(t3) {
              this.videoElementProvider.isVideoReady() && (e2.Log(e2.GetStackTrace(), "touch move", 6), this.emitTouchData("TouchMove", t3.touches), t3.preventDefault());
            }
            emitTouchData(t3, s3) {
              if (!this.videoElementProvider.isVideoReady()) return;
              const n2 = this.videoElementProvider.getVideoParentElement().getBoundingClientRect(), r2 = this.toStreamerMessagesProvider.toStreamerHandlers;
              for (let i2 = 0; i2 < s3.length; i2++) {
                const o2 = 1, a2 = s3[i2], l2 = a2.clientX - n2.left, d2 = a2.clientY - n2.top;
                e2.Log(e2.GetStackTrace(), `F${this.fingerIds.get(a2.identifier)}=(${l2}, ${d2})`, 6);
                const c2 = this.coordinateConverter.normalizeAndQuantizeUnsigned(l2, d2);
                switch (t3) {
                  case "TouchStart":
                    r2.get("TouchStart")([o2, c2.x, c2.y, this.fingerIds.get(a2.identifier), this.maxByteValue * (a2.force > 0 ? a2.force : 1), c2.inRange ? 1 : 0]);
                    break;
                  case "TouchEnd":
                    r2.get("TouchEnd")([o2, c2.x, c2.y, this.fingerIds.get(a2.identifier), this.maxByteValue * a2.force, c2.inRange ? 1 : 0]);
                    break;
                  case "TouchMove":
                    r2.get("TouchMove")([o2, c2.x, c2.y, this.fingerIds.get(a2.identifier), this.maxByteValue * (a2.force > 0 ? a2.force : 1), c2.inRange ? 1 : 0]);
                }
              }
            }
          }
          class tt {
            constructor(e3) {
              this.gamePadEventListenerTracker = new Qe(), this.toStreamerMessagesProvider = e3, this.requestAnimationFrame = (window.mozRequestAnimationFrame || window.webkitRequestAnimationFrame || window.requestAnimationFrame).bind(window);
              const t3 = window;
              if (window.addEventListener("beforeunload", ((e4) => this.onBeforeUnload(e4))), "GamepadEvent" in t3) {
                const e4 = (e5) => this.gamePadConnectHandler(e5), t4 = (e5) => this.gamePadDisconnectHandler(e5);
                window.addEventListener("gamepadconnected", e4), window.addEventListener("gamepaddisconnected", t4), this.gamePadEventListenerTracker.addUnregisterCallback((() => window.removeEventListener("gamepadconnected", e4))), this.gamePadEventListenerTracker.addUnregisterCallback((() => window.removeEventListener("gamepaddisconnected", t4)));
              } else if ("WebKitGamepadEvent" in t3) {
                const e4 = (e5) => this.gamePadConnectHandler(e5), t4 = (e5) => this.gamePadDisconnectHandler(e5);
                window.addEventListener("webkitgamepadconnected", e4), window.addEventListener("webkitgamepaddisconnected", t4), this.gamePadEventListenerTracker.addUnregisterCallback((() => window.removeEventListener("webkitgamepadconnected", e4))), this.gamePadEventListenerTracker.addUnregisterCallback((() => window.removeEventListener("webkitgamepaddisconnected", t4)));
              }
              if (this.controllers = [], navigator.getGamepads) for (const e4 of navigator.getGamepads()) e4 && this.gamePadConnectHandler(new GamepadEvent("gamepadconnected", { gamepad: e4 }));
            }
            unregisterGamePadEvents() {
              this.gamePadEventListenerTracker.unregisterAll();
              for (const e3 of this.controllers) void 0 !== e3.id && this.onGamepadDisconnected(e3.id);
              this.controllers = [], this.onGamepadConnected = () => {
              }, this.onGamepadDisconnected = () => {
              };
            }
            gamePadConnectHandler(t3) {
              e2.Log(e2.GetStackTrace(), "Gamepad connect handler", 6);
              const s3 = t3.gamepad, n2 = { currentState: s3, prevState: s3, id: void 0 };
              this.controllers.push(n2), this.controllers[s3.index].currentState = s3, this.controllers[s3.index].prevState = s3, e2.Log(e2.GetStackTrace(), "gamepad: " + s3.id + " connected", 6), window.requestAnimationFrame((() => this.updateStatus())), this.onGamepadConnected();
            }
            gamePadDisconnectHandler(t3) {
              e2.Log(e2.GetStackTrace(), "Gamepad disconnect handler", 6), e2.Log(e2.GetStackTrace(), "gamepad: " + t3.gamepad.id + " disconnected", 6);
              const s3 = this.controllers[t3.gamepad.index];
              delete this.controllers[t3.gamepad.index], this.controllers = this.controllers.filter(((e3) => void 0 !== e3)), this.onGamepadDisconnected(s3.id);
            }
            scanGamePads() {
              const e3 = navigator.getGamepads ? navigator.getGamepads() : navigator.webkitGetGamepads ? navigator.webkitGetGamepads() : [];
              for (let t3 = 0; t3 < e3.length; t3++) e3[t3] && e3[t3].index in this.controllers && (this.controllers[e3[t3].index].currentState = e3[t3]);
            }
            updateStatus() {
              this.scanGamePads();
              const e3 = this.toStreamerMessagesProvider.toStreamerHandlers;
              for (const t3 of this.controllers) {
                const s3 = void 0 === t3.id ? this.controllers.indexOf(t3) : t3.id, n2 = t3.currentState;
                for (let n3 = 0; n3 < t3.currentState.buttons.length; n3++) {
                  const r2 = t3.currentState.buttons[n3], i2 = t3.prevState.buttons[n3];
                  r2.pressed ? n3 == De.LeftTrigger ? e3.get("GamepadAnalog")([s3, 5, r2.value]) : n3 == De.RightTrigger ? e3.get("GamepadAnalog")([s3, 6, r2.value]) : e3.get("GamepadButtonPressed")([s3, n3, i2.pressed ? 1 : 0]) : !r2.pressed && i2.pressed && (n3 == De.LeftTrigger ? e3.get("GamepadAnalog")([s3, 5, 0]) : n3 == De.RightTrigger ? e3.get("GamepadAnalog")([s3, 6, 0]) : e3.get("GamepadButtonReleased")([s3, n3, 0]));
                }
                for (let t4 = 0; t4 < n2.axes.length; t4 += 2) {
                  const r2 = parseFloat(n2.axes[t4].toFixed(4)), i2 = -parseFloat(n2.axes[t4 + 1].toFixed(4));
                  e3.get("GamepadAnalog")([s3, t4 + 1, r2]), e3.get("GamepadAnalog")([s3, t4 + 2, i2]);
                }
                this.controllers[s3].prevState = n2;
              }
              this.controllers.length > 0 && this.requestAnimationFrame((() => this.updateStatus()));
            }
            onGamepadResponseReceived(e3) {
              for (const t3 of this.controllers) if (void 0 === t3.id) {
                t3.id = e3;
                break;
              }
            }
            onGamepadConnected() {
            }
            onGamepadDisconnected(e3) {
            }
            onBeforeUnload(e3) {
              for (const e4 of this.controllers) this.onGamepadDisconnected(e4.id);
            }
          }
          !(function(e3) {
            e3[e3.RightClusterBottomButton = 0] = "RightClusterBottomButton", e3[e3.RightClusterRightButton = 1] = "RightClusterRightButton", e3[e3.RightClusterLeftButton = 2] = "RightClusterLeftButton", e3[e3.RightClusterTopButton = 3] = "RightClusterTopButton", e3[e3.LeftShoulder = 4] = "LeftShoulder", e3[e3.RightShoulder = 5] = "RightShoulder", e3[e3.LeftTrigger = 6] = "LeftTrigger", e3[e3.RightTrigger = 7] = "RightTrigger", e3[e3.SelectOrBack = 8] = "SelectOrBack", e3[e3.StartOrForward = 9] = "StartOrForward", e3[e3.LeftAnalogPress = 10] = "LeftAnalogPress", e3[e3.RightAnalogPress = 11] = "RightAnalogPress", e3[e3.LeftClusterTopButton = 12] = "LeftClusterTopButton", e3[e3.LeftClusterBottomButton = 13] = "LeftClusterBottomButton", e3[e3.LeftClusterLeftButton = 14] = "LeftClusterLeftButton", e3[e3.LeftClusterRightButton = 15] = "LeftClusterRightButton", e3[e3.CentreButton = 16] = "CentreButton", e3[e3.LeftStickHorizontal = 0] = "LeftStickHorizontal", e3[e3.LeftStickVertical = 1] = "LeftStickVertical", e3[e3.RightStickHorizontal = 2] = "RightStickHorizontal", e3[e3.RightStickVertical = 3] = "RightStickVertical";
          })(De || (De = {}));
          class st {
            constructor(e3, t3, s3) {
              this.activeKeys = new nt(), this.toStreamerMessagesProvider = e3, this.videoElementProvider = t3, this.coordinateConverter = s3;
            }
            registerKeyBoard(t3) {
              e2.Log(e2.GetStackTrace(), "Register Keyboard Events", 7);
              const s3 = new je(this.toStreamerMessagesProvider, t3, this.activeKeys);
              return s3.registerKeyBoardEvents(), s3;
            }
            registerMouse(t3) {
              e2.Log(e2.GetStackTrace(), "Register Mouse Events", 7);
              const s3 = new Ze(this.toStreamerMessagesProvider, this.videoElementProvider, this.coordinateConverter, this.activeKeys);
              switch (t3) {
                case Te.LockedMouse:
                  s3.registerLockedMouseEvents(s3);
                  break;
                case Te.HoveringMouse:
                  s3.registerHoveringMouseEvents(s3);
                  break;
                default:
                  e2.Info(e2.GetStackTrace(), "unknown Control Scheme Type Defaulting to Locked Mouse Events"), s3.registerLockedMouseEvents(s3);
              }
              return s3;
            }
            registerTouch(t3, s3) {
              if (e2.Log(e2.GetStackTrace(), "Registering Touch", 6), t3) {
                const e3 = new $e(this.toStreamerMessagesProvider, this.videoElementProvider, this.coordinateConverter);
                return e3.setVideoElementParentClientRect(s3), e3;
              }
              return new et(this.toStreamerMessagesProvider, this.videoElementProvider, this.coordinateConverter);
            }
            registerGamePad() {
              return e2.Log(e2.GetStackTrace(), "Register Game Pad", 7), new tt(this.toStreamerMessagesProvider);
            }
          }
          class nt {
            constructor() {
              this.activeKeys = [], this.activeKeys = [];
            }
            getActiveKeys() {
              return this.activeKeys;
            }
          }
          class rt {
            constructor(e3, t3) {
              this.lastTimeResized = (/* @__PURE__ */ new Date()).getTime(), this.videoElement = document.createElement("video"), this.config = t3, this.videoElement.id = "streamingVideo", this.videoElement.disablePictureInPicture = true, this.videoElement.playsInline = true, this.videoElement.style.width = "100%", this.videoElement.style.height = "100%", this.videoElement.style.position = "absolute", this.videoElement.style.pointerEvents = "all", e3.appendChild(this.videoElement), this.onResizePlayerCallback = () => {
                console.log("Resolution changed, restyling player, did you forget to override this function?");
              }, this.onMatchViewportResolutionCallback = () => {
                console.log("Resolution changed and match viewport resolution is turned on, did you forget to override this function?");
              }, this.videoElement.onclick = () => {
                null != this.audioElement && this.audioElement.paused && this.audioElement.play(), this.videoElement.paused && this.videoElement.play();
              }, this.videoElement.onloadedmetadata = () => {
                this.onVideoInitialized();
              }, window.addEventListener("resize", (() => this.resizePlayerStyle()), true), window.addEventListener("orientationchange", (() => this.onOrientationChange()));
            }
            setAudioElement(e3) {
              this.audioElement = e3;
            }
            play() {
              return this.videoElement.muted = this.config.isFlagEnabled(he.StartVideoMuted), this.videoElement.autoplay = this.config.isFlagEnabled(he.AutoPlayVideo), this.videoElement.play();
            }
            isPaused() {
              return this.videoElement.paused;
            }
            isVideoReady() {
              return void 0 !== this.videoElement.readyState && this.videoElement.readyState > 0;
            }
            hasVideoSource() {
              return void 0 !== this.videoElement.srcObject && null !== this.videoElement.srcObject;
            }
            getVideoElement() {
              return this.videoElement;
            }
            getVideoParentElement() {
              return this.videoElement.parentElement;
            }
            setVideoEnabled(e3) {
              this.videoElement.srcObject.getTracks().forEach(((t3) => t3.enabled = e3));
            }
            onVideoInitialized() {
            }
            onOrientationChange() {
              clearTimeout(this.orientationChangeTimeout), this.orientationChangeTimeout = window.setTimeout((() => {
                this.resizePlayerStyle();
              }), 500);
            }
            resizePlayerStyle() {
              const e3 = this.getVideoParentElement();
              e3 && (this.updateVideoStreamSize(), e3.classList.contains("fixed-size") || this.resizePlayerStyleToFillParentElement(), this.onResizePlayerCallback());
            }
            resizePlayerStyleToFillParentElement() {
              this.getVideoParentElement().setAttribute("style", "top: 0px; left: 0px; width: 100%; height: 100%; cursor: default;");
            }
            updateVideoStreamSize() {
              if (this.config.isFlagEnabled(he.MatchViewportResolution)) if ((/* @__PURE__ */ new Date()).getTime() - this.lastTimeResized > 300) {
                const e3 = this.getVideoParentElement();
                if (!e3) return;
                this.onMatchViewportResolutionCallback(e3.clientWidth, e3.clientHeight), this.lastTimeResized = (/* @__PURE__ */ new Date()).getTime();
              } else e2.Log(e2.GetStackTrace(), "Resizing too often - skipping", 6), clearTimeout(this.resizeTimeoutHandle), this.resizeTimeoutHandle = window.setTimeout((() => this.updateVideoStreamSize()), 100);
            }
          }
          class it {
            constructor() {
              this.toStreamerHandlers = /* @__PURE__ */ new Map(), this.fromStreamerHandlers = /* @__PURE__ */ new Map(), this.toStreamerMessages = /* @__PURE__ */ new Map(), this.fromStreamerMessages = /* @__PURE__ */ new Map();
            }
            populateDefaultProtocol() {
              this.toStreamerMessages.set("IFrameRequest", { id: 0, structure: [] }), this.toStreamerMessages.set("RequestQualityControl", { id: 1, structure: [] }), this.toStreamerMessages.set("FpsRequest", { id: 2, structure: [] }), this.toStreamerMessages.set("AverageBitrateRequest", { id: 3, structure: [] }), this.toStreamerMessages.set("StartStreaming", { id: 4, structure: [] }), this.toStreamerMessages.set("StopStreaming", { id: 5, structure: [] }), this.toStreamerMessages.set("LatencyTest", { id: 6, structure: ["string"] }), this.toStreamerMessages.set("RequestInitialSettings", { id: 7, structure: [] }), this.toStreamerMessages.set("TestEcho", { id: 8, structure: [] }), this.toStreamerMessages.set("DataChannelLatencyTest", { id: 9, structure: [] }), this.toStreamerMessages.set("UIInteraction", { id: 50, structure: ["string"] }), this.toStreamerMessages.set("Command", { id: 51, structure: ["string"] }), this.toStreamerMessages.set("KeyDown", { id: 60, structure: ["uint8", "uint8"] }), this.toStreamerMessages.set("KeyUp", { id: 61, structure: ["uint8"] }), this.toStreamerMessages.set("KeyPress", { id: 62, structure: ["uint16"] }), this.toStreamerMessages.set("MouseEnter", { id: 70, structure: [] }), this.toStreamerMessages.set("MouseLeave", { id: 71, structure: [] }), this.toStreamerMessages.set("MouseDown", { id: 72, structure: ["uint8", "uint16", "uint16"] }), this.toStreamerMessages.set("MouseUp", { id: 73, structure: ["uint8", "uint16", "uint16"] }), this.toStreamerMessages.set("MouseMove", { id: 74, structure: ["uint16", "uint16", "int16", "int16"] }), this.toStreamerMessages.set("MouseWheel", { id: 75, structure: ["int16", "uint16", "uint16"] }), this.toStreamerMessages.set("MouseDouble", { id: 76, structure: ["uint8", "uint16", "uint16"] }), this.toStreamerMessages.set("TouchStart", { id: 80, structure: ["uint8", "uint16", "uint16", "uint8", "uint8", "uint8"] }), this.toStreamerMessages.set("TouchEnd", { id: 81, structure: ["uint8", "uint16", "uint16", "uint8", "uint8", "uint8"] }), this.toStreamerMessages.set("TouchMove", { id: 82, structure: ["uint8", "uint16", "uint16", "uint8", "uint8", "uint8"] }), this.toStreamerMessages.set("GamepadConnected", { id: 93, structure: [] }), this.toStreamerMessages.set("GamepadButtonPressed", { id: 90, structure: ["uint8", "uint8", "uint8"] }), this.toStreamerMessages.set("GamepadButtonReleased", { id: 91, structure: ["uint8", "uint8", "uint8"] }), this.toStreamerMessages.set("GamepadAnalog", { id: 92, structure: ["uint8", "uint8", "double"] }), this.toStreamerMessages.set("GamepadDisconnected", { id: 94, structure: ["uint8"] }), this.fromStreamerMessages.set(0, "QualityControlOwnership"), this.fromStreamerMessages.set(1, "Response"), this.fromStreamerMessages.set(2, "Command"), this.fromStreamerMessages.set(3, "FreezeFrame"), this.fromStreamerMessages.set(4, "UnfreezeFrame"), this.fromStreamerMessages.set(5, "VideoEncoderAvgQP"), this.fromStreamerMessages.set(6, "LatencyTest"), this.fromStreamerMessages.set(7, "InitialSettings"), this.fromStreamerMessages.set(8, "FileExtension"), this.fromStreamerMessages.set(9, "FileMimeType"), this.fromStreamerMessages.set(10, "FileContents"), this.fromStreamerMessages.set(11, "TestEcho"), this.fromStreamerMessages.set(12, "InputControlOwnership"), this.fromStreamerMessages.set(13, "GamepadResponse"), this.fromStreamerMessages.set(14, "DataChannelLatencyTest"), this.fromStreamerMessages.set(255, "Protocol");
            }
            registerMessageHandler(t3, s3, n2) {
              switch (t3) {
                case Oe.ToStreamer:
                  this.toStreamerHandlers.set(s3, n2);
                  break;
                case Oe.FromStreamer:
                  this.fromStreamerHandlers.set(s3, n2);
                  break;
                default:
                  e2.Log(e2.GetStackTrace(), `Unknown message direction ${t3}`);
              }
            }
          }
          !(function(e3) {
            e3[e3.ToStreamer = 0] = "ToStreamer", e3[e3.FromStreamer = 1] = "FromStreamer";
          })(Oe || (Oe = {}));
          class ot {
            constructor() {
              this.responseEventListeners = /* @__PURE__ */ new Map();
            }
            addResponseEventListener(e3, t3) {
              this.responseEventListeners.set(e3, t3);
            }
            removeResponseEventListener(e3) {
              this.responseEventListeners.delete(e3);
            }
            onResponse(t3) {
              e2.Log(e2.GetStackTrace(), "DataChannelReceiveMessageType.Response", 6);
              const s3 = new TextDecoder("utf-16").decode(t3.slice(1));
              e2.Log(e2.GetStackTrace(), s3, 6), this.responseEventListeners.forEach(((e3) => {
                e3(s3);
              }));
            }
          }
          class at {
            constructor(e3, t3) {
              this.dataChannelSender = e3, this.toStreamerMessagesMapProvider = t3;
            }
            sendMessageToStreamer(t3, s3) {
              void 0 === s3 && (s3 = []);
              const n2 = this.toStreamerMessagesMapProvider.toStreamerMessages.get(t3);
              if (void 0 === n2) return void e2.Error(e2.GetStackTrace(), `Attempted to send a message to the streamer with message type: ${t3}, but the frontend hasn't been configured to send such a message. Check you've added the message type in your cpp`);
              if (n2.structure && s3 && n2.structure.length !== s3.length) return void e2.Error(e2.GetStackTrace(), `Provided message data doesn't match expected layout. Expected [ ${n2.structure.map(((e3) => {
                switch (e3) {
                  case "uint8":
                  case "uint16":
                  case "int16":
                  case "float":
                  case "double":
                    return "number";
                  case "string":
                    return "string";
                }
              })).toString()} ] but received [ ${s3.map(((e3) => typeof e3)).toString()} ]`);
              let r2 = 0;
              const i2 = new TextEncoder();
              s3.forEach(((e3, t4) => {
                switch (n2.structure[t4]) {
                  case "uint8":
                    r2 += 1;
                    break;
                  case "uint16":
                  case "int16":
                    r2 += 2;
                    break;
                  case "float":
                    r2 += 4;
                    break;
                  case "double":
                    r2 += 8;
                    break;
                  case "string":
                    r2 += 2, r2 += 2 * i2.encode(e3).length;
                }
              }));
              const o2 = new DataView(new ArrayBuffer(r2 + 1));
              o2.setUint8(0, n2.id);
              let a2 = 1;
              s3.forEach(((e3, t4) => {
                switch (n2.structure[t4]) {
                  case "uint8":
                    o2.setUint8(a2, e3), a2 += 1;
                    break;
                  case "uint16":
                    o2.setUint16(a2, e3, true), a2 += 2;
                    break;
                  case "int16":
                    o2.setInt16(a2, e3, true), a2 += 2;
                    break;
                  case "float":
                    o2.setFloat32(a2, e3, true), a2 += 4;
                    break;
                  case "double":
                    o2.setFloat64(a2, e3, true), a2 += 8;
                    break;
                  case "string":
                    o2.setUint16(a2, e3.length, true), a2 += 2;
                    for (let t5 = 0; t5 < e3.length; t5++) o2.setUint16(a2, e3.charCodeAt(t5), true), a2 += 2;
                }
              })), this.dataChannelSender.canSend() ? this.dataChannelSender.sendData(o2.buffer) : e2.Info(e2.GetStackTrace(), `Data channel cannot send yet, skipping sending message: ${t3} - ${new Uint8Array(o2.buffer)}`);
            }
          }
          class lt {
            constructor(e3) {
              this.sendMessageController = e3;
            }
            SendRequestQualityControl() {
              this.sendMessageController.sendMessageToStreamer("RequestQualityControl");
            }
            SendMaxFpsRequest() {
              this.sendMessageController.sendMessageToStreamer("FpsRequest");
            }
            SendAverageBitrateRequest() {
              this.sendMessageController.sendMessageToStreamer("AverageBitrateRequest");
            }
            SendStartStreaming() {
              this.sendMessageController.sendMessageToStreamer("StartStreaming");
            }
            SendStopStreaming() {
              this.sendMessageController.sendMessageToStreamer("StopStreaming");
            }
            SendRequestInitialSettings() {
              this.sendMessageController.sendMessageToStreamer("RequestInitialSettings");
            }
          }
          class dt {
            constructor(e3) {
              this.dataChannelProvider = e3;
            }
            canSend() {
              return void 0 !== this.dataChannelProvider.getDataChannelInstance().dataChannel && "open" == this.dataChannelProvider.getDataChannelInstance().dataChannel.readyState;
            }
            sendData(t3) {
              const s3 = this.dataChannelProvider.getDataChannelInstance();
              "open" == s3.dataChannel.readyState ? (s3.dataChannel.send(t3), e2.Log(e2.GetStackTrace(), `Message Sent: ${new Uint8Array(t3)}`, 6), this.resetAfkWarningTimerOnDataSend()) : e2.Error(e2.GetStackTrace(), `Message Failed: ${new Uint8Array(t3)}`);
            }
            resetAfkWarningTimerOnDataSend() {
            }
          }
          class ct {
            constructor(e3) {
              this.videoElementProvider = e3, this.normalizeAndQuantizeUnsignedFunc = () => {
                throw new Error("Normalize and quantize unsigned, method not implemented.");
              }, this.normalizeAndQuantizeSignedFunc = () => {
                throw new Error("Normalize and unquantize signed, method not implemented.");
              }, this.denormalizeAndUnquantizeUnsignedFunc = () => {
                throw new Error("Denormalize and unquantize unsigned, method not implemented.");
              };
            }
            normalizeAndQuantizeUnsigned(e3, t3) {
              return this.normalizeAndQuantizeUnsignedFunc(e3, t3);
            }
            unquantizeAndDenormalizeUnsigned(e3, t3) {
              return this.denormalizeAndUnquantizeUnsignedFunc(e3, t3);
            }
            normalizeAndQuantizeSigned(e3, t3) {
              return this.normalizeAndQuantizeSignedFunc(e3, t3);
            }
            setupNormalizeAndQuantize() {
              if (this.videoElementParent = this.videoElementProvider.getVideoParentElement(), this.videoElement = this.videoElementProvider.getVideoElement(), this.videoElementParent && this.videoElement) {
                const t3 = this.videoElementParent.clientWidth || 1, s3 = this.videoElementParent.clientHeight || 1, n2 = this.videoElement.videoWidth || 1, r2 = s3 / t3, i2 = (this.videoElement.videoHeight || 1) / n2;
                r2 > i2 ? (e2.Log(e2.GetStackTrace(), "Setup Normalize and Quantize for playerAspectRatio > videoAspectRatio", 6), this.ratio = r2 / i2, this.normalizeAndQuantizeUnsignedFunc = (e3, t4) => this.normalizeAndQuantizeUnsignedPlayerBigger(e3, t4), this.normalizeAndQuantizeSignedFunc = (e3, t4) => this.normalizeAndQuantizeSignedPlayerBigger(e3, t4), this.denormalizeAndUnquantizeUnsignedFunc = (e3, t4) => this.denormalizeAndUnquantizeUnsignedPlayerBigger(e3, t4)) : (e2.Log(e2.GetStackTrace(), "Setup Normalize and Quantize for playerAspectRatio <= videoAspectRatio", 6), this.ratio = i2 / r2, this.normalizeAndQuantizeUnsignedFunc = (e3, t4) => this.normalizeAndQuantizeUnsignedPlayerSmaller(e3, t4), this.normalizeAndQuantizeSignedFunc = (e3, t4) => this.normalizeAndQuantizeSignedPlayerSmaller(e3, t4), this.denormalizeAndUnquantizeUnsignedFunc = (e3, t4) => this.denormalizeAndUnquantizeUnsignedPlayerSmaller(e3, t4));
              }
            }
            normalizeAndQuantizeUnsignedPlayerBigger(e3, t3) {
              const s3 = e3 / this.videoElementParent.clientWidth, n2 = this.ratio * (t3 / this.videoElementParent.clientHeight - 0.5) + 0.5;
              return s3 < 0 || s3 > 1 || n2 < 0 || n2 > 1 ? new ht(false, 65535, 65535) : new ht(true, 65536 * s3, 65536 * n2);
            }
            denormalizeAndUnquantizeUnsignedPlayerBigger(e3, t3) {
              const s3 = e3 / 65536, n2 = (t3 / 65536 - 0.5) / this.ratio + 0.5;
              return new ut(s3 * this.videoElementParent.clientWidth, n2 * this.videoElementParent.clientHeight);
            }
            normalizeAndQuantizeSignedPlayerBigger(e3, t3) {
              const s3 = e3 / (0.5 * this.videoElementParent.clientWidth), n2 = this.ratio * t3 / (0.5 * this.videoElementParent.clientHeight);
              return new gt(32767 * s3, 32767 * n2);
            }
            normalizeAndQuantizeUnsignedPlayerSmaller(e3, t3) {
              const s3 = this.ratio * (e3 / this.videoElementParent.clientWidth - 0.5) + 0.5, n2 = t3 / this.videoElementParent.clientHeight;
              return s3 < 0 || s3 > 1 || n2 < 0 || n2 > 1 ? new ht(false, 65535, 65535) : new ht(true, 65536 * s3, 65536 * n2);
            }
            denormalizeAndUnquantizeUnsignedPlayerSmaller(e3, t3) {
              const s3 = (e3 / 65536 - 0.5) / this.ratio + 0.5, n2 = t3 / 65536;
              return new ut(s3 * this.videoElementParent.clientWidth, n2 * this.videoElementParent.clientHeight);
            }
            normalizeAndQuantizeSignedPlayerSmaller(e3, t3) {
              const s3 = this.ratio * e3 / (0.5 * this.videoElementParent.clientWidth), n2 = t3 / (0.5 * this.videoElementParent.clientHeight);
              return new gt(32767 * s3, 32767 * n2);
            }
          }
          class ht {
            constructor(e3, t3, s3) {
              this.inRange = e3, this.x = t3, this.y = s3;
            }
          }
          class ut {
            constructor(e3, t3) {
              this.x = e3, this.y = t3;
            }
          }
          class gt {
            constructor(e3, t3) {
              this.x = e3, this.y = t3;
            }
          }
          class mt {
            constructor(e3, t3) {
              this.shouldShowPlayOverlay = true, this.autoJoinTimer = void 0, this.config = e3, this.pixelStreaming = t3, this.responseController = new ot(), this.file = new We(), this.sdpConstraints = { offerToReceiveAudio: true, offerToReceiveVideo: true }, this.afkController = new Ee(this.config, this.pixelStreaming, this.onAfkTriggered.bind(this)), this.afkController.onAFKTimedOutCallback = () => {
                this.closeSignalingServer("You have been disconnected due to inactivity");
              }, this.freezeFrameController = new E(this.pixelStreaming.videoElementParent), this.videoPlayer = new rt(this.pixelStreaming.videoElementParent, this.config), this.videoPlayer.onVideoInitialized = () => this.handleVideoInitialized(), this.videoPlayer.onMatchViewportResolutionCallback = (e4, t4) => {
                const s3 = { "Resolution.Width": e4, "Resolution.Height": t4 };
                this.streamMessageController.toStreamerHandlers.get("Command")([JSON.stringify(s3)]);
              }, this.videoPlayer.onResizePlayerCallback = () => {
                this.setUpMouseAndFreezeFrame();
              }, this.streamController = new f(this.videoPlayer), this.coordinateConverter = new ct(this.videoPlayer), this.sendrecvDataChannelController = new ye(), this.recvDataChannelController = new ye(), this.registerDataChannelEventEmitters(this.sendrecvDataChannelController), this.registerDataChannelEventEmitters(this.recvDataChannelController), this.dataChannelSender = new dt(this.sendrecvDataChannelController), this.dataChannelSender.resetAfkWarningTimerOnDataSend = () => this.afkController.resetAfkWarningTimer(), this.streamMessageController = new it(), this.webSocketController = new C(), this.webSocketController.onConfig = (e4) => this.handleOnConfigMessage(e4), this.webSocketController.onStreamerList = (e4) => this.handleStreamerListMessage(e4), this.webSocketController.onStreamerIDChanged = (e4) => this.handleStreamerIDChangedMessage(e4), this.webSocketController.onPlayerCount = (e4) => {
                this.pixelStreaming._onPlayerCount(e4.count);
              }, this.webSocketController.onOpen.addEventListener("open", (() => {
                this.config.isFlagEnabled(he.BrowserSendOffer) || this.webSocketController.requestStreamerList();
              })), this.webSocketController.onClose.addEventListener("close", ((e4) => {
                const t4 = this.shouldReconnect && 1001 != e4.detail.code && this.config.getNumericSettingValue(ge.MaxReconnectAttempts) > 0, s3 = this.disconnectMessage ? this.disconnectMessage : e4.detail.reason;
                this.pixelStreaming._onDisconnect(s3, !t4 && !this.isReconnecting), this.afkController.stopAfkWarningTimer(), this.statsTimerHandle && void 0 !== this.statsTimerHandle && window.clearInterval(this.statsTimerHandle), this.setVideoEncoderAvgQP(0), this.setTouchInputEnabled(false), this.setMouseInputEnabled(false), this.setKeyboardInputEnabled(false), this.setGamePadInputEnabled(false), t4 && setTimeout((() => {
                  this.isReconnecting = true, this.reconnectAttempt++, this.tryReconnect(e4.detail.reason);
                }), 2e3);
              })), this.sendMessageController = new at(this.dataChannelSender, this.streamMessageController), this.toStreamerMessagesController = new lt(this.sendMessageController), this.registerMessageHandlers(), this.streamMessageController.populateDefaultProtocol(), this.inputClassesFactory = new st(this.streamMessageController, this.videoPlayer, this.coordinateConverter), this.isUsingSFU = false, this.isQualityController = false, this.preferredCodec = "", this.shouldReconnect = true, this.isReconnecting = false, this.reconnectAttempt = 0, this.config._addOnOptionSettingChangedListener(ve.StreamerId, ((e4) => {
                "" !== e4 && (this.peerConnectionController.peerConnection.close(), this.peerConnectionController.createPeerConnection(this.peerConfig, this.preferredCodec), this.subscribedStream = e4, this.webSocketController.sendSubscribe(e4));
              })), this.setVideoEncoderAvgQP(-1), this.signallingUrlBuilder = () => {
                let e4 = this.config.getTextSettingValue(pe.SignallingServerUrl);
                return this.config.isFlagEnabled(he.BrowserSendOffer) && (e4 += "?" + he.BrowserSendOffer + "=true"), e4;
              };
            }
            requestUnquantizedAndDenormalizeUnsigned(e3, t3) {
              return this.coordinateConverter.unquantizeAndDenormalizeUnsigned(e3, t3);
            }
            handleOnMessage(t3) {
              const s3 = new Uint8Array(t3.data);
              e2.Log(e2.GetStackTrace(), "Message incoming:" + s3, 6);
              const n2 = this.streamMessageController.fromStreamerMessages.get(s3[0]);
              this.streamMessageController.fromStreamerHandlers.get(n2)(t3.data);
            }
            registerMessageHandlers() {
              this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "QualityControlOwnership", ((e3) => this.onQualityControlOwnership(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "Response", ((e3) => this.responseController.onResponse(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "Command", ((e3) => {
                this.onCommand(e3);
              })), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "FreezeFrame", ((e3) => this.onFreezeFrameMessage(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "UnfreezeFrame", (() => this.invalidateFreezeFrameAndEnableVideo())), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "VideoEncoderAvgQP", ((e3) => this.handleVideoEncoderAvgQP(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "LatencyTest", ((e3) => this.handleLatencyTestResult(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "DataChannelLatencyTest", ((e3) => this.handleDataChannelLatencyTestResponse(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "InitialSettings", ((e3) => this.handleInitialSettings(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "FileExtension", ((e3) => this.onFileExtension(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "FileMimeType", ((e3) => this.onFileMimeType(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "FileContents", ((e3) => this.onFileContents(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "TestEcho", (() => {
              })), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "InputControlOwnership", ((e3) => this.onInputControlOwnership(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "GamepadResponse", ((e3) => this.onGamepadResponse(e3))), this.streamMessageController.registerMessageHandler(Oe.FromStreamer, "Protocol", ((e3) => this.onProtocolMessage(e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "IFrameRequest", (() => this.sendMessageController.sendMessageToStreamer("IFrameRequest"))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "RequestQualityControl", (() => this.sendMessageController.sendMessageToStreamer("RequestQualityControl"))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "FpsRequest", (() => this.sendMessageController.sendMessageToStreamer("FpsRequest"))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "AverageBitrateRequest", (() => this.sendMessageController.sendMessageToStreamer("AverageBitrateRequest"))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "StartStreaming", (() => this.sendMessageController.sendMessageToStreamer("StartStreaming"))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "StopStreaming", (() => this.sendMessageController.sendMessageToStreamer("StopStreaming"))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "LatencyTest", ((e3) => this.sendMessageController.sendMessageToStreamer("LatencyTest", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "RequestInitialSettings", (() => this.sendMessageController.sendMessageToStreamer("RequestInitialSettings"))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "TestEcho", (() => {
              })), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "UIInteraction", ((e3) => this.sendMessageController.sendMessageToStreamer("UIInteraction", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "Command", ((e3) => this.sendMessageController.sendMessageToStreamer("Command", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "TextboxEntry", ((e3) => this.sendMessageController.sendMessageToStreamer("TextboxEntry", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "KeyDown", ((e3) => this.sendMessageController.sendMessageToStreamer("KeyDown", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "KeyUp", ((e3) => this.sendMessageController.sendMessageToStreamer("KeyUp", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "KeyPress", ((e3) => this.sendMessageController.sendMessageToStreamer("KeyPress", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "MouseEnter", ((e3) => this.sendMessageController.sendMessageToStreamer("MouseEnter", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "MouseLeave", ((e3) => this.sendMessageController.sendMessageToStreamer("MouseLeave", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "MouseDown", ((e3) => this.sendMessageController.sendMessageToStreamer("MouseDown", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "MouseUp", ((e3) => this.sendMessageController.sendMessageToStreamer("MouseUp", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "MouseMove", ((e3) => this.sendMessageController.sendMessageToStreamer("MouseMove", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "MouseWheel", ((e3) => this.sendMessageController.sendMessageToStreamer("MouseWheel", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "MouseDouble", ((e3) => this.sendMessageController.sendMessageToStreamer("MouseDouble", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "TouchStart", ((e3) => this.sendMessageController.sendMessageToStreamer("TouchStart", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "TouchEnd", ((e3) => this.sendMessageController.sendMessageToStreamer("TouchEnd", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "TouchMove", ((e3) => this.sendMessageController.sendMessageToStreamer("TouchMove", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "GamepadConnected", (() => this.sendMessageController.sendMessageToStreamer("GamepadConnected"))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "GamepadButtonPressed", ((e3) => this.sendMessageController.sendMessageToStreamer("GamepadButtonPressed", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "GamepadButtonReleased", ((e3) => this.sendMessageController.sendMessageToStreamer("GamepadButtonReleased", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "GamepadAnalog", ((e3) => this.sendMessageController.sendMessageToStreamer("GamepadAnalog", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "GamepadDisconnected", ((e3) => this.sendMessageController.sendMessageToStreamer("GamepadDisconnected", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "XREyeViews", ((e3) => this.sendMessageController.sendMessageToStreamer("XREyeViews", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "XRHMDTransform", ((e3) => this.sendMessageController.sendMessageToStreamer("XRHMDTransform", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "XRControllerTransform", ((e3) => this.sendMessageController.sendMessageToStreamer("XRControllerTransform", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "XRSystem", ((e3) => this.sendMessageController.sendMessageToStreamer("XRSystem", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "XRButtonTouched", ((e3) => this.sendMessageController.sendMessageToStreamer("XRButtonTouched", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "XRButtonTouchReleased", ((e3) => this.sendMessageController.sendMessageToStreamer("XRButtonTouchReleased", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "XRButtonPressed", ((e3) => this.sendMessageController.sendMessageToStreamer("XRButtonPressed", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "XRButtonReleased", ((e3) => this.sendMessageController.sendMessageToStreamer("XRButtonReleased", e3))), this.streamMessageController.registerMessageHandler(Oe.ToStreamer, "XRAnalog", ((e3) => this.sendMessageController.sendMessageToStreamer("XRAnalog", e3)));
            }
            onCommand(t3) {
              e2.Log(e2.GetStackTrace(), "DataChannelReceiveMessageType.Command", 6);
              const s3 = new TextDecoder("utf-16").decode(t3.slice(1));
              e2.Log(e2.GetStackTrace(), "Data Channel Command: " + s3, 6);
              const n2 = JSON.parse(s3);
              "onScreenKeyboard" === n2.command && this.pixelStreaming._activateOnScreenKeyboard(n2);
            }
            onProtocolMessage(t3) {
              try {
                const s3 = new TextDecoder("utf-16").decode(t3.slice(1)), n2 = JSON.parse(s3);
                Object.prototype.hasOwnProperty.call(n2, "Direction") || e2.Error(e2.GetStackTrace(), "Malformed protocol received. Ensure the protocol message contains a direction");
                const r2 = n2.Direction;
                delete n2.Direction, e2.Log(e2.GetStackTrace(), `Received new ${r2 == Oe.FromStreamer ? "FromStreamer" : "ToStreamer"} protocol. Updating existing protocol...`), Object.keys(n2).forEach(((t4) => {
                  const s4 = n2[t4];
                  switch (r2) {
                    case Oe.ToStreamer:
                      if (!Object.prototype.hasOwnProperty.call(s4, "id")) return void e2.Error(e2.GetStackTrace(), `ToStreamer->${t4} protocol definition was malformed as it didn't contain at least an id

                                           Definition was: ${JSON.stringify(s4, null, 2)}`);
                      if ("UIInteraction" === t4 || "Command" === t4 || "LatencyTest" === t4) return;
                      this.streamMessageController.toStreamerHandlers.get(t4) ? this.streamMessageController.toStreamerMessages.set(t4, s4) : e2.Error(e2.GetStackTrace(), `There was no registered handler for "${t4}" - try adding one using registerMessageHandler(MessageDirection.ToStreamer, "${t4}", myHandler)`);
                      break;
                    case Oe.FromStreamer:
                      if (!Object.prototype.hasOwnProperty.call(s4, "id")) return void e2.Error(e2.GetStackTrace(), `FromStreamer->${t4} protocol definition was malformed as it didn't contain at least an id

                            Definition was: ${JSON.stringify(s4, null, 2)}`);
                      this.streamMessageController.fromStreamerHandlers.get(t4) ? this.streamMessageController.fromStreamerMessages.set(s4.id, t4) : e2.Error(e2.GetStackTrace(), `There was no registered handler for "${s4}" - try adding one using registerMessageHandler(MessageDirection.FromStreamer, "${t4}", myHandler)`);
                      break;
                    default:
                      e2.Error(e2.GetStackTrace(), `Unknown direction: ${r2}`);
                  }
                })), this.toStreamerMessagesController.SendRequestInitialSettings(), this.toStreamerMessagesController.SendRequestQualityControl();
              } catch (t4) {
                e2.Log(e2.GetStackTrace(), t4);
              }
            }
            onInputControlOwnership(t3) {
              const s3 = new Uint8Array(t3);
              e2.Log(e2.GetStackTrace(), "DataChannelReceiveMessageType.InputControlOwnership", 6);
              const n2 = new Boolean(s3[1]).valueOf();
              e2.Log(e2.GetStackTrace(), `Received input controller message - will your input control the stream: ${n2}`), this.pixelStreaming._onInputControlOwnership(n2);
            }
            onGamepadResponse(e3) {
              const t3 = new TextDecoder("utf-16").decode(e3.slice(1)), s3 = JSON.parse(t3);
              this.gamePadController.onGamepadResponseReceived(s3.controllerId);
            }
            onAfkTriggered() {
              this.afkController.onAfkClick(), this.videoPlayer.isPaused() && this.videoPlayer.hasVideoSource() && this.playStream();
            }
            setAfkEnabled(e3) {
              e3 ? this.onAfkTriggered() : this.afkController.stopAfkWarningTimer();
            }
            tryReconnect(t3) {
              this.webSocketController ? (this.isReconnecting = true, this.webSocketController.webSocket && this.webSocketController.webSocket.readyState != WebSocket.CLOSED ? (this.closeSignalingServer(`${t3} Restarting stream...`), setTimeout((() => {
                this.tryReconnect(t3);
              }), 3e3)) : (this.pixelStreaming._onWebRtcAutoConnect(), this.connectToSignallingServer())) : e2.Log(e2.GetStackTrace(), "The Web Socket Controller does not exist so this will not work right now.");
            }
            loadFreezeFrameOrShowPlayOverlay() {
              this.pixelStreaming.dispatchEvent(new X({ shouldShowPlayOverlay: this.shouldShowPlayOverlay, isValid: this.freezeFrameController.valid, jpegData: this.freezeFrameController.jpeg })), true === this.shouldShowPlayOverlay ? (e2.Log(e2.GetStackTrace(), "showing play overlay"), this.resizePlayerStyle()) : (e2.Log(e2.GetStackTrace(), "showing freeze frame"), this.freezeFrameController.showFreezeFrame()), setTimeout((() => {
                this.videoPlayer.setVideoEnabled(false);
              }), this.freezeFrameController.freezeFrameDelay);
            }
            onFreezeFrameMessage(t3) {
              e2.Log(e2.GetStackTrace(), "DataChannelReceiveMessageType.FreezeFrame", 6);
              const s3 = new Uint8Array(t3);
              this.freezeFrameController.processFreezeFrameMessage(s3, (() => this.loadFreezeFrameOrShowPlayOverlay()));
            }
            invalidateFreezeFrameAndEnableVideo() {
              e2.Log(e2.GetStackTrace(), "DataChannelReceiveMessageType.FreezeFrame", 6), setTimeout((() => {
                this.pixelStreaming.dispatchEvent(new j()), this.freezeFrameController.hideFreezeFrame();
              }), this.freezeFrameController.freezeFrameDelay), this.videoPlayer.getVideoElement() && this.videoPlayer.setVideoEnabled(true);
            }
            onFileExtension(e3) {
              const t3 = new Uint8Array(e3);
              Ve.setExtensionFromBytes(t3, this.file);
            }
            onFileMimeType(e3) {
              const t3 = new Uint8Array(e3);
              Ve.setMimeTypeFromBytes(t3, this.file);
            }
            onFileContents(e3) {
              const t3 = new Uint8Array(e3);
              Ve.setContentsFromBytes(t3, this.file);
            }
            playStream() {
              if (!this.videoPlayer.getVideoElement()) {
                const t3 = "Could not play video stream because the video player was not initialized correctly.";
                return this.pixelStreaming.dispatchEvent(new Q({ message: t3 })), e2.Error(e2.GetStackTrace(), t3), void this.closeSignalingServer("Stream not initialized correctly");
              }
              if (this.videoPlayer.hasVideoSource()) {
                if (this.setTouchInputEnabled(this.config.isFlagEnabled(he.TouchInput)), this.pixelStreaming.dispatchEvent(new $()), this.streamController.audioElement.srcObject) {
                  const t3 = this.config.isFlagEnabled(he.StartVideoMuted);
                  this.streamController.audioElement.muted = t3, t3 ? this.playVideo() : this.streamController.audioElement.play().then((() => {
                    this.playVideo();
                  })).catch(((t4) => {
                    e2.Log(e2.GetStackTrace(), t4), e2.Log(e2.GetStackTrace(), "Browser does not support autoplaying video without interaction - to resolve this we are going to show the play button overlay."), this.pixelStreaming.dispatchEvent(new q({ reason: t4 }));
                  }));
                } else this.playVideo();
                this.shouldShowPlayOverlay = false, this.freezeFrameController.showFreezeFrame();
              } else e2.Warning(e2.GetStackTrace(), "Cannot play stream, the video element has no srcObject to play.");
            }
            playVideo() {
              this.videoPlayer.play().catch(((t3) => {
                this.streamController.audioElement.srcObject && this.streamController.audioElement.pause(), e2.Log(e2.GetStackTrace(), t3), e2.Log(e2.GetStackTrace(), "Browser does not support autoplaying video without interaction - to resolve this we are going to show the play button overlay."), this.pixelStreaming.dispatchEvent(new q({ reason: t3 }));
              }));
            }
            autoPlayVideoOrSetUpPlayOverlay() {
              this.config.isFlagEnabled(he.AutoPlayVideo) && this.playStream(), this.resizePlayerStyle();
            }
            connectToSignallingServer() {
              this.locallyClosed = false, this.shouldReconnect = true, this.disconnectMessage = null;
              const e3 = this.signallingUrlBuilder();
              this.webSocketController.connect(e3);
            }
            startSession(t3) {
              if (this.peerConfig = t3, this.config.isFlagEnabled(he.ForceTURN) && !this.checkTurnServerAvailability(t3)) return e2.Info(e2.GetStackTrace(), "No turn server was found in the Peer Connection Options. TURN cannot be forced, closing connection. Please use STUN instead"), void this.closeSignalingServer("TURN cannot be forced, closing connection. Please use STUN instead.");
              this.peerConnectionController = new Ue(this.peerConfig, this.config, this.preferredCodec), this.peerConnectionController.onVideoStats = (e3) => this.handleVideoStats(e3), this.peerConnectionController.onSendWebRTCOffer = (e3) => this.handleSendWebRTCOffer(e3), this.peerConnectionController.onSendWebRTCAnswer = (e3) => this.handleSendWebRTCAnswer(e3), this.peerConnectionController.onPeerIceCandidate = (e3) => this.handleSendIceCandidate(e3), this.peerConnectionController.onDataChannel = (e3) => this.handleDataChannel(e3), this.peerConnectionController.showTextOverlayConnecting = () => this.pixelStreaming._onWebRtcConnecting(), this.peerConnectionController.showTextOverlaySetupFailure = () => this.pixelStreaming._onWebRtcFailed();
              let s3 = false;
              this.peerConnectionController.onIceConnectionStateChange = () => {
                !s3 && ["connected", "completed"].includes(this.peerConnectionController.peerConnection.iceConnectionState) && (this.pixelStreaming._onWebRtcConnected(), s3 = true);
              }, this.peerConnectionController.onTrack = (e3) => this.streamController.handleOnTrack(e3), this.config.isFlagEnabled(he.BrowserSendOffer) && (this.sendrecvDataChannelController.createDataChannel(this.peerConnectionController.peerConnection, "cirrus", this.datachannelOptions), this.sendrecvDataChannelController.handleOnMessage = (e3) => this.handleOnMessage(e3), this.peerConnectionController.createOffer(this.sdpConstraints, this.config));
            }
            checkTurnServerAvailability(t3) {
              if (!t3.iceServers) return e2.Info(e2.GetStackTrace(), "A turn sever was not found"), false;
              for (const s3 of t3.iceServers) for (const t4 of s3.urls) if (t4.includes("turn")) return e2.Log(e2.GetStackTrace(), `A turn sever was found at ${t4}`), true;
              return e2.Info(e2.GetStackTrace(), "A turn sever was not found"), false;
            }
            handleOnConfigMessage(e3) {
              this.resizePlayerStyle(), this.startSession(e3.peerConnectionOptions), this.webSocketController.onWebRtcAnswer = (e4) => this.handleWebRtcAnswer(e4), this.webSocketController.onWebRtcOffer = (e4) => this.handleWebRtcOffer(e4), this.webSocketController.onWebRtcPeerDataChannels = (e4) => this.handleWebRtcSFUPeerDatachannels(e4), this.webSocketController.onIceCandidate = (e4) => this.handleIceCandidate(e4);
            }
            handleStreamerListMessage(t3) {
              e2.Log(e2.GetStackTrace(), `Got streamer list ${t3.ids}`, 6);
              let s3 = null;
              var n2 = this.config.getSettingOption(ve.StreamerId);
              n2.selected.toString().trim() && (s3 = n2.selected);
              const r2 = [...t3.ids];
              r2.unshift(""), this.config.setOptionSettingOptions(ve.StreamerId, r2);
              let i2 = null;
              const o2 = this.config.isFlagEnabled(he.WaitForStreamer), a2 = this.config.getNumericSettingValue(ge.MaxReconnectAttempts), l2 = this.config.getNumericSettingValue(ge.StreamerAutoJoinInterval), d2 = this.config.useUrlParams, c2 = new URLSearchParams(window.location.search);
              d2 && c2.has(ve.StreamerId) ? s3 = c2.get(ve.StreamerId) : this.subscribedStream && (s3 = this.subscribedStream), s3 && t3.ids.includes(s3) ? i2 = s3 : s3 && o2 || 1 != t3.ids.length || (i2 = t3.ids[0]), i2 ? (this.isReconnecting = false, this.reconnectAttempt = 0, this.config.setOptionSettingValue(ve.StreamerId, i2)) : o2 && (this.reconnectAttempt < a2 ? (this.isReconnecting = true, this.reconnectAttempt++, setTimeout((() => {
                this.webSocketController.requestStreamerList();
              }), l2)) : (this.reconnectAttempt = 0, this.isReconnecting = false, this.shouldReconnect = false)), this.pixelStreaming.dispatchEvent(new Y({ messageStreamerList: t3, autoSelectedStreamerId: i2, wantedStreamerId: s3 }));
            }
            handleStreamerIDChangedMessage(e3) {
              const t3 = e3.newID;
              var s3 = this.config.getSettingOption(ve.StreamerId), n2 = s3.onChange;
              s3.onChange = () => {
              };
              for (var r2 = s3.options, i2 = 0; i2 < r2.length; ++i2) if (r2[i2] == this.subscribedStream) {
                r2[i2] = t3;
                break;
              }
              s3.options = r2, s3.selected = t3, s3.onChange = n2, this.subscribedStream = e3.newID, this.pixelStreaming.dispatchEvent(new Z({ newID: t3 }));
            }
            handleWebRtcAnswer(t3) {
              e2.Log(e2.GetStackTrace(), `Got answer sdp ${t3.sdp}`, 6);
              const s3 = { sdp: t3.sdp, type: "answer" };
              this.peerConnectionController.receiveAnswer(s3), this.handlePostWebrtcNegotiation();
            }
            handleWebRtcOffer(t3) {
              e2.Log(e2.GetStackTrace(), `Got offer sdp ${t3.sdp}`, 6), this.isUsingSFU = !!t3.sfu && t3.sfu, this.isUsingSFU && (this.peerConnectionController.preferredCodec = "");
              const s3 = { sdp: t3.sdp, type: "offer" };
              this.peerConnectionController.receiveOffer(s3, this.config), this.handlePostWebrtcNegotiation();
            }
            handleWebRtcSFUPeerDatachannels(e3) {
              const t3 = { ordered: true, negotiated: true, id: e3.sendStreamId }, s3 = e3.sendStreamId != e3.recvStreamId;
              if (this.sendrecvDataChannelController.createDataChannel(this.peerConnectionController.peerConnection, s3 ? "send-datachannel" : "datachannel", t3), s3) {
                const t4 = { ordered: true, negotiated: true, id: e3.recvStreamId };
                this.recvDataChannelController.createDataChannel(this.peerConnectionController.peerConnection, "recv-datachannel", t4), this.recvDataChannelController.handleOnOpen = () => this.webSocketController.sendSFURecvDataChannelReady(), this.recvDataChannelController.handleOnMessage = (e4) => this.handleOnMessage(e4);
              } else this.sendrecvDataChannelController.handleOnMessage = (e4) => this.handleOnMessage(e4);
            }
            handlePostWebrtcNegotiation() {
              this.afkController.startAfkWarningTimer(), this.pixelStreaming._onWebRtcSdp(), this.statsTimerHandle && void 0 !== this.statsTimerHandle && window.clearInterval(this.statsTimerHandle), this.statsTimerHandle = window.setInterval((() => this.getStats()), 1e3), this.setMouseInputEnabled(this.config.isFlagEnabled(he.MouseInput)), this.setKeyboardInputEnabled(this.config.isFlagEnabled(he.KeyboardInput)), this.setGamePadInputEnabled(this.config.isFlagEnabled(he.GamepadInput));
            }
            handleIceCandidate(t3) {
              e2.Log(e2.GetStackTrace(), "Web RTC Controller: onWebRtcIce", 6);
              const s3 = new RTCIceCandidate(t3);
              this.peerConnectionController.handleOnIce(s3);
            }
            handleSendIceCandidate(t3) {
              e2.Log(e2.GetStackTrace(), "OnIceCandidate", 6), t3.candidate && t3.candidate.candidate && this.webSocketController.sendIceCandidate(t3.candidate);
            }
            handleDataChannel(t3) {
              e2.Log(e2.GetStackTrace(), "Data channel created for us by browser as we are a receiving peer.", 6), this.sendrecvDataChannelController.dataChannel = t3.channel, this.sendrecvDataChannelController.setupDataChannel(), this.sendrecvDataChannelController.handleOnMessage = (e3) => this.handleOnMessage(e3);
            }
            handleSendWebRTCOffer(t3) {
              e2.Log(e2.GetStackTrace(), "Sending the offer to the Server", 6);
              const s3 = { minBitrateBps: 1e3 * this.config.getNumericSettingValue(ge.WebRTCMinBitrate), maxBitrateBps: 1e3 * this.config.getNumericSettingValue(ge.WebRTCMaxBitrate) };
              this.webSocketController.sendWebRtcOffer(t3, s3);
            }
            handleSendWebRTCAnswer(t3) {
              e2.Log(e2.GetStackTrace(), "Sending the answer to the Server", 6);
              const s3 = { minBitrateBps: 1e3 * this.config.getNumericSettingValue(ge.WebRTCMinBitrate), maxBitrateBps: 1e3 * this.config.getNumericSettingValue(ge.WebRTCMaxBitrate) };
              this.webSocketController.sendWebRtcAnswer(t3, s3), this.isUsingSFU && this.webSocketController.sendWebRtcDatachannelRequest();
            }
            setUpMouseAndFreezeFrame() {
              this.videoElementParentClientRect = this.videoPlayer.getVideoParentElement().getBoundingClientRect(), this.coordinateConverter.setupNormalizeAndQuantize(), this.freezeFrameController.freezeFrame.resize();
            }
            closeSignalingServer(e3) {
              var t3;
              this.locallyClosed = true, this.shouldReconnect = false, this.disconnectMessage = e3, null === (t3 = this.webSocketController) || void 0 === t3 || t3.close();
            }
            closePeerConnection() {
              var e3;
              null === (e3 = this.peerConnectionController) || void 0 === e3 || e3.close();
            }
            close() {
              this.closeSignalingServer(""), this.closePeerConnection();
            }
            getStats() {
              this.peerConnectionController.generateStats();
            }
            sendLatencyTest() {
              this.latencyStartTime = Date.now(), this.streamMessageController.toStreamerHandlers.get("LatencyTest")([JSON.stringify({ StartTime: this.latencyStartTime })]);
            }
            sendDataChannelLatencyTest(e3) {
              this.streamMessageController.toStreamerHandlers.get("DataChannelLatencyTest")([JSON.stringify(e3)]);
            }
            sendEncoderMinQP(t3) {
              e2.Log(e2.GetStackTrace(), `MinQP=${t3}
`, 6), null != t3 && this.streamMessageController.toStreamerHandlers.get("Command")([JSON.stringify({ "Encoder.MinQP": t3 })]);
            }
            sendEncoderMaxQP(t3) {
              e2.Log(e2.GetStackTrace(), `MaxQP=${t3}
`, 6), null != t3 && this.streamMessageController.toStreamerHandlers.get("Command")([JSON.stringify({ "Encoder.MaxQP": t3 })]);
            }
            sendWebRTCMinBitrate(t3) {
              e2.Log(e2.GetStackTrace(), `WebRTC Min Bitrate=${t3}`, 6), null != t3 && this.streamMessageController.toStreamerHandlers.get("Command")([JSON.stringify({ "WebRTC.MinBitrate": t3 })]);
            }
            sendWebRTCMaxBitrate(t3) {
              e2.Log(e2.GetStackTrace(), `WebRTC Max Bitrate=${t3}`, 6), null != t3 && this.streamMessageController.toStreamerHandlers.get("Command")([JSON.stringify({ "WebRTC.MaxBitrate": t3 })]);
            }
            sendWebRTCFps(t3) {
              e2.Log(e2.GetStackTrace(), `WebRTC FPS=${t3}`, 6), null != t3 && (this.streamMessageController.toStreamerHandlers.get("Command")([JSON.stringify({ "WebRTC.Fps": t3 })]), this.streamMessageController.toStreamerHandlers.get("Command")([JSON.stringify({ "WebRTC.MaxFps": t3 })]));
            }
            sendShowFps() {
              e2.Log(e2.GetStackTrace(), "----   Sending show stat to UE   ----", 6), this.streamMessageController.toStreamerHandlers.get("Command")([JSON.stringify({ "stat.fps": "" })]);
            }
            sendIframeRequest() {
              e2.Log(e2.GetStackTrace(), "----   Sending Request for an IFrame  ----", 6), this.streamMessageController.toStreamerHandlers.get("IFrameRequest")();
            }
            emitUIInteraction(t3) {
              e2.Log(e2.GetStackTrace(), "----   Sending custom UIInteraction message   ----", 6), this.streamMessageController.toStreamerHandlers.get("UIInteraction")([JSON.stringify(t3)]);
            }
            emitCommand(t3) {
              e2.Log(e2.GetStackTrace(), "----   Sending custom Command message   ----", 6), this.streamMessageController.toStreamerHandlers.get("Command")([JSON.stringify(t3)]);
            }
            emitConsoleCommand(t3) {
              e2.Log(e2.GetStackTrace(), "----   Sending custom Command:ConsoleCommand message   ----", 6), this.streamMessageController.toStreamerHandlers.get("Command")([JSON.stringify({ ConsoleCommand: t3 })]);
            }
            sendRequestQualityControlOwnership() {
              e2.Log(e2.GetStackTrace(), "----   Sending Request to Control Quality  ----", 6), this.toStreamerMessagesController.SendRequestQualityControl();
            }
            handleLatencyTestResult(t3) {
              e2.Log(e2.GetStackTrace(), "DataChannelReceiveMessageType.latencyTest", 6);
              const s3 = new TextDecoder("utf-16").decode(t3.slice(1)), n2 = new He();
              Object.assign(n2, JSON.parse(s3)), n2.processFields(), n2.testStartTimeMs = this.latencyStartTime, n2.browserReceiptTimeMs = Date.now(), n2.latencyExcludingDecode = ~~(n2.browserReceiptTimeMs - n2.testStartTimeMs), n2.testDuration = ~~(n2.TransmissionTimeMs - n2.ReceiptTimeMs), n2.networkLatency = ~~(n2.latencyExcludingDecode - n2.testDuration), n2.frameDisplayDeltaTimeMs && n2.browserReceiptTimeMs && (n2.endToEndLatency = (n2.frameDisplayDeltaTimeMs, n2.networkLatency, ~~+n2.CaptureToSendMs)), this.pixelStreaming._onLatencyTestResult(n2);
            }
            handleDataChannelLatencyTestResponse(t3) {
              e2.Log(e2.GetStackTrace(), "DataChannelReceiveMessageType.dataChannelLatencyResponse", 6);
              const s3 = new TextDecoder("utf-16").decode(t3.slice(1)), n2 = JSON.parse(s3);
              this.pixelStreaming._onDataChannelLatencyTestResponse(n2);
            }
            handleInitialSettings(t3) {
              e2.Log(e2.GetStackTrace(), "DataChannelReceiveMessageType.InitialSettings", 6);
              const s3 = new TextDecoder("utf-16").decode(t3.slice(1)), n2 = JSON.parse(s3), r2 = new Ge();
              n2.Encoder && (r2.EncoderSettings = n2.Encoder), n2.WebRTC && (r2.WebRTCSettings = n2.WebRTC), n2.PixelStreaming && (r2.PixelStreamingSettings = n2.PixelStreaming), n2.ConfigOptions && void 0 !== n2.ConfigOptions.DefaultToHover && this.config.setFlagEnabled(he.HoveringMouseMode, !!n2.ConfigOptions.DefaultToHover), r2.ueCompatible(), e2.Log(e2.GetStackTrace(), s3, 6), this.pixelStreaming._onInitialSettings(r2);
            }
            handleVideoEncoderAvgQP(t3) {
              e2.Log(e2.GetStackTrace(), "DataChannelReceiveMessageType.VideoEncoderAvgQP", 6);
              const s3 = Number(new TextDecoder("utf-16").decode(t3.slice(1)));
              this.setVideoEncoderAvgQP(s3);
            }
            handleVideoInitialized() {
              this.pixelStreaming._onVideoInitialized(), this.autoPlayVideoOrSetUpPlayOverlay(), this.resizePlayerStyle(), this.videoPlayer.updateVideoStreamSize();
            }
            onQualityControlOwnership(t3) {
              const s3 = new Uint8Array(t3);
              e2.Log(e2.GetStackTrace(), "DataChannelReceiveMessageType.QualityControlOwnership", 6), this.isQualityController = new Boolean(s3[1]).valueOf(), e2.Log(e2.GetStackTrace(), `Received quality controller message, will control quality: ${this.isQualityController}`), this.pixelStreaming._onQualityControlOwnership(this.isQualityController);
            }
            handleVideoStats(e3) {
              this.pixelStreaming._onVideoStats(e3);
            }
            resizePlayerStyle() {
              this.videoPlayer.resizePlayerStyle();
            }
            setPreferredCodec(e3) {
              this.preferredCodec = e3, this.peerConnectionController && (this.peerConnectionController.preferredCodec = e3, this.peerConnectionController.updateCodecSelection = false);
            }
            setVideoEncoderAvgQP(e3) {
              this.videoAvgQp = e3, this.pixelStreaming._onVideoEncoderAvgQP(this.videoAvgQp);
            }
            setKeyboardInputEnabled(e3) {
              var t3;
              null === (t3 = this.keyboardController) || void 0 === t3 || t3.unregisterKeyBoardEvents(), e3 && (this.keyboardController = this.inputClassesFactory.registerKeyBoard(this.config));
            }
            setMouseInputEnabled(e3) {
              var t3;
              if (null === (t3 = this.mouseController) || void 0 === t3 || t3.unregisterMouseEvents(), e3) {
                const e4 = this.config.isFlagEnabled(he.HoveringMouseMode) ? Te.HoveringMouse : Te.LockedMouse;
                this.mouseController = this.inputClassesFactory.registerMouse(e4);
              }
            }
            setTouchInputEnabled(e3) {
              var t3;
              null === (t3 = this.touchController) || void 0 === t3 || t3.unregisterTouchEvents(), e3 && (this.touchController = this.inputClassesFactory.registerTouch(this.config.isFlagEnabled(he.FakeMouseWithTouches), this.videoElementParentClientRect));
            }
            setGamePadInputEnabled(e3) {
              var t3;
              null === (t3 = this.gamePadController) || void 0 === t3 || t3.unregisterGamePadEvents(), e3 && (this.gamePadController = this.inputClassesFactory.registerGamePad(), this.gamePadController.onGamepadConnected = () => {
                this.streamMessageController.toStreamerHandlers.get("GamepadConnected")();
              }, this.gamePadController.onGamepadDisconnected = (e4) => {
                this.streamMessageController.toStreamerHandlers.get("GamepadDisconnected")([e4]);
              });
            }
            registerDataChannelEventEmitters(e3) {
              e3.onOpen = (e4, t3) => this.pixelStreaming.dispatchEvent(new B({ label: e4, event: t3 })), e3.onClose = (e4, t3) => this.pixelStreaming.dispatchEvent(new z({ label: e4, event: t3 })), e3.onError = (e4, t3) => this.pixelStreaming.dispatchEvent(new _({ label: e4, event: t3 }));
            }
            registerMessageHandler(t3, s3, n2) {
              s3 === Oe.FromStreamer && void 0 === n2 && e2.Warning(e2.GetStackTrace(), `Unable to register handler for ${t3} as no handler was passed`), this.streamMessageController.registerMessageHandler(s3, t3, ((e3) => void 0 === n2 && s3 === Oe.ToStreamer ? this.sendMessageController.sendMessageToStreamer(t3, e3) : n2(e3)));
            }
          }
          class pt {
            constructor(e3) {
              this.toStreamerMessagesProvider = e3, this.controllers = [];
            }
            static deepCopyGamepad(e3) {
              return JSON.parse(JSON.stringify({ buttons: e3.buttons.map(((e4) => JSON.parse(JSON.stringify({ pressed: e4.pressed, touched: e4.touched, value: e4.value })))), axes: e3.axes }));
            }
            updateStatus(e3, t3, s3) {
              if (e3.gamepad) {
                const n2 = t3.getPose(e3.gripSpace, s3);
                if (!n2) return;
                let r2 = 0;
                e3.profiles.includes("htc-vive") ? r2 = 1 : e3.profiles.includes("oculus-touch") && (r2 = 2), this.toStreamerMessagesProvider.toStreamerHandlers.get("XRSystem")([r2]);
                let i2 = 2;
                switch (e3.handedness) {
                  case "left":
                    i2 = 0;
                    break;
                  case "right":
                    i2 = 1;
                }
                const o2 = n2.transform.matrix, a2 = [];
                for (let e4 = 0; e4 < 16; e4++) a2[e4] = new Float32Array([o2[e4]])[0];
                this.toStreamerMessagesProvider.toStreamerHandlers.get("XRControllerTransform")([a2[0], a2[4], a2[8], a2[12], a2[1], a2[5], a2[9], a2[13], a2[2], a2[6], a2[10], a2[14], a2[3], a2[7], a2[11], a2[15], i2]), void 0 === this.controllers[i2] && (this.controllers[i2] = { prevState: void 0, currentState: void 0, id: void 0 }, this.controllers[i2].prevState = pt.deepCopyGamepad(e3.gamepad)), this.controllers[i2].currentState = pt.deepCopyGamepad(e3.gamepad);
                const l2 = this.controllers[i2], d2 = l2.currentState, c2 = l2.prevState;
                for (let e4 = 0; e4 < d2.buttons.length; e4++) {
                  const t4 = d2.buttons[e4], s4 = c2.buttons[e4];
                  if (t4.pressed) {
                    let t5 = s4.pressed ? 1 : 0;
                    this.toStreamerMessagesProvider.toStreamerHandlers.get("XRButtonPressed")([i2, e4, t5]);
                  } else s4.pressed && this.toStreamerMessagesProvider.toStreamerHandlers.get("XRButtonReleased")([i2, e4, 0]);
                  if (t4.touched) {
                    let t5 = s4.touched ? 1 : 0;
                    this.toStreamerMessagesProvider.toStreamerHandlers.get("XRButtonTouched")([i2, e4, t5]);
                  } else s4.touched && this.toStreamerMessagesProvider.toStreamerHandlers.get("XRButtonTouchReleased")([i2, e4, 0]);
                }
                for (let e4 = 0; e4 < d2.axes.length; e4++) {
                  let t4 = d2.axes[e4];
                  t4 != c2.axes[e4] && this.toStreamerMessagesProvider.toStreamerHandlers.get("XRAnalog")([i2, e4, t4]);
                }
                this.controllers[i2].prevState = d2;
              }
            }
          }
          class St {
            constructor(e3) {
              this.xrViewerPose = null, this.videoTexture = null, this.prevVideoWidth = 0, this.prevVideoHeight = 0, this.leftView = null, this.rightView = null, this.xrSession = null, this.webRtcController = e3, this.xrGamepadController = new pt(this.webRtcController.streamMessageController), this.onSessionEnded = new EventTarget(), this.onSessionStarted = new EventTarget(), this.onFrame = new EventTarget();
            }
            xrClicked() {
              if (this.xrSession) this.xrSession.end();
              else {
                if (!navigator.xr) return void e2.Error(e2.GetStackTrace(), "This browser does not support XR.");
                navigator.xr.requestSession("immersive-vr", { optionalFeatures: [] }).then(((e3) => {
                  this.onXrSessionStarted(e3);
                }));
              }
            }
            onXrSessionEnded() {
              e2.Log(e2.GetStackTrace(), "XR Session ended"), this.xrSession = null, this.onSessionEnded.dispatchEvent(new Event("xrSessionEnded"));
            }
            initGL() {
              if (this.gl) return;
              const e3 = document.createElement("canvas");
              this.gl = e3.getContext("webgl2", { xrCompatible: true }), this.gl.clearColor(0, 0, 0, 1);
            }
            initShaders() {
              const e3 = this.gl.createShader(this.gl.VERTEX_SHADER);
              this.gl.shaderSource(e3, "\n        attribute vec2 a_position;\n        attribute vec2 a_texCoord;\n\n        // varyings\n        varying vec2 v_texCoord;\n\n        void main() {\n           gl_Position = vec4(a_position.x, a_position.y, 0, 1);\n           // pass the texCoord to the fragment shader\n           // The GPU will interpolate this value between points.\n           v_texCoord = a_texCoord;\n        }\n        "), this.gl.compileShader(e3);
              const t3 = this.gl.createShader(this.gl.FRAGMENT_SHADER);
              this.gl.shaderSource(t3, "\n        precision mediump float;\n\n        // our texture\n        uniform sampler2D u_image;\n\n        // the texCoords passed in from the vertex shader.\n        varying vec2 v_texCoord;\n\n        void main() {\n           gl_FragColor = texture2D(u_image, v_texCoord);\n        }\n        "), this.gl.compileShader(t3);
              const s3 = this.gl.createProgram();
              this.gl.attachShader(s3, e3), this.gl.attachShader(s3, t3), this.gl.linkProgram(s3), this.gl.useProgram(s3), this.positionLocation = this.gl.getAttribLocation(s3, "a_position"), this.texcoordLocation = this.gl.getAttribLocation(s3, "a_texCoord");
            }
            updateVideoTexture() {
              this.videoTexture || (this.videoTexture = this.gl.createTexture(), this.gl.bindTexture(this.gl.TEXTURE_2D, this.videoTexture), this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE), this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE), this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR), this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR));
              let e3 = this.webRtcController.videoPlayer.getVideoElement().videoHeight, t3 = this.webRtcController.videoPlayer.getVideoElement().videoWidth;
              this.prevVideoHeight != e3 || this.prevVideoWidth != t3 ? this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, t3, e3, 0, this.gl.RGBA, this.gl.UNSIGNED_BYTE, this.webRtcController.videoPlayer.getVideoElement()) : this.gl.texSubImage2D(this.gl.TEXTURE_2D, 0, 0, 0, t3, e3, this.gl.RGBA, this.gl.UNSIGNED_BYTE, this.webRtcController.videoPlayer.getVideoElement()), this.prevVideoHeight = e3, this.prevVideoWidth = t3;
            }
            initBuffers() {
              this.positionBuffer = this.gl.createBuffer(), this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer), this.gl.enableVertexAttribArray(this.positionLocation), this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array([-1, 1, 1, 1, -1, -1, -1, -1, 1, 1, 1, -1]), this.gl.STATIC_DRAW), this.gl.vertexAttribPointer(this.positionLocation, 2, this.gl.FLOAT, false, 0, 0), this.texcoordBuffer = this.gl.createBuffer(), this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.texcoordBuffer), this.gl.enableVertexAttribArray(this.texcoordLocation), this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), this.gl.STATIC_DRAW), this.gl.vertexAttribPointer(this.texcoordLocation, 2, this.gl.FLOAT, false, 0, 0);
            }
            onXrSessionStarted(t3) {
              e2.Log(e2.GetStackTrace(), "XR Session started"), this.xrSession = t3, this.xrSession.addEventListener("end", (() => {
                this.onXrSessionEnded();
              })), this.initGL(), this.initShaders(), this.initBuffers(), t3.requestReferenceSpace("local").then(((e3) => {
                if (this.xrRefSpace = e3, this.xrSession.updateRenderState({ baseLayer: new XRWebGLLayer(this.xrSession, this.gl) }), this.xrSession.supportedFrameRates) for (let e4 of this.xrSession.supportedFrameRates) 90 == e4 && t3.updateTargetFrameRate(90);
                this.xrSession.requestAnimationFrame(this.onXrFrame.bind(this));
              })), this.onSessionStarted.dispatchEvent(new Event("xrSessionStarted"));
            }
            sendXRDataToUE() {
              if (null == this.leftView || null == this.rightView) return;
              const e3 = this.leftView.transform.matrix, t3 = this.leftView.projectionMatrix, s3 = this.rightView.transform.matrix, n2 = this.rightView.projectionMatrix;
              this.webRtcController.streamMessageController.toStreamerHandlers.get("XREyeViews")([e3[0], e3[4], e3[8], e3[12], e3[1], e3[5], e3[9], e3[13], e3[2], e3[6], e3[10], e3[14], e3[3], e3[7], e3[11], e3[15], t3[0], t3[4], t3[8], t3[12], t3[1], t3[5], t3[9], t3[13], t3[2], t3[6], t3[10], t3[14], t3[3], t3[7], t3[11], t3[15], s3[0], s3[4], s3[8], s3[12], s3[1], s3[5], s3[9], s3[13], s3[2], s3[6], s3[10], s3[14], s3[3], s3[7], s3[11], s3[15], n2[0], n2[4], n2[8], n2[12], n2[1], n2[5], n2[9], n2[13], n2[2], n2[6], n2[10], n2[14], n2[3], n2[7], n2[11], n2[15]]);
            }
            onXrFrame(e3, t3) {
              if (this.xrViewerPose = t3.getViewerPose(this.xrRefSpace), this.xrViewerPose) {
                if (this.updateViews(), null == this.leftView || null == this.rightView) return;
                this.sendXRDataToUE(), this.updateVideoTexture(), this.render();
              }
              this.webRtcController.config.isFlagEnabled(he.XRControllerInput) && this.xrSession.inputSources.forEach(((e4, s3, n2) => {
                this.xrGamepadController.updateStatus(e4, t3, this.xrRefSpace);
              }), this), this.xrSession.requestAnimationFrame(((e4, t4) => this.onXrFrame(e4, t4))), this.onFrame.dispatchEvent(new ae({ time: e3, frame: t3 }));
            }
            updateViews() {
              if (this.xrViewerPose) for (const e3 of this.xrViewerPose.views) "left" === e3.eye ? this.leftView = e3 : "right" === e3.eye && (this.rightView = e3);
            }
            render() {
              if (!this.gl) return;
              const e3 = this.xrSession.renderState.baseLayer;
              this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, e3.framebuffer), this.gl.viewport(0, 0, e3.framebufferWidth, e3.framebufferHeight), this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);
            }
            static isSessionSupported(t3) {
              return "https:" !== location.protocol && e2.Info(null, "WebXR requires https, if you want WebXR use https."), navigator.xr ? navigator.xr.isSessionSupported(t3) : new Promise((() => false));
            }
          }
          class vt {
            constructor(e3) {
              this.editTextButton = null, this.hiddenInput = null, "ontouchstart" in document.documentElement && this.createOnScreenKeyboardHelpers(e3);
            }
            unquantizeAndDenormalizeUnsigned(e3, t3) {
              return null;
            }
            createOnScreenKeyboardHelpers(e3) {
              this.hiddenInput || (this.hiddenInput = document.createElement("input"), this.hiddenInput.id = "hiddenInput", this.hiddenInput.maxLength = 0, this.hiddenInput.style.position = "absolute", this.hiddenInput.style.left = "-10%", this.hiddenInput.style.width = "0px", this.hiddenInput.style.opacity = "0", e3.appendChild(this.hiddenInput)), this.editTextButton || (this.editTextButton = document.createElement("button"), this.editTextButton.id = "editTextButton", this.editTextButton.innerHTML = "edit text", e3.appendChild(this.editTextButton), this.editTextButton.style.display = "none", this.editTextButton.addEventListener("touchend", ((e4) => {
                this.hiddenInput.focus(), e4.preventDefault();
              })));
            }
            showOnScreenKeyboard(e3) {
              if (e3.showOnScreenKeyboard) {
                this.editTextButton.style.display = "default";
                const t3 = this.unquantizeAndDenormalizeUnsigned(e3.x, e3.y);
                this.editTextButton.style.top = t3.y.toString() + "px", this.editTextButton.style.left = (t3.x - 40).toString() + "px";
              } else this.editTextButton.style.display = "none", this.hiddenInput.blur();
            }
          }
          class Ct {
            constructor(e3) {
              this.seq = e3.Seq, this.playerSentTimestamp = Date.now(), this.requestFillerSize = e3.Filler ? e3.Filler.length : 0;
            }
            update(e3) {
              this.playerReceivedTimestamp = Date.now(), this.streamerReceivedTimestamp = e3.ReceivedTimestamp, this.streamerSentTimestamp = e3.SentTimestamp, this.responseFillerSize = e3.Filler ? e3.Filler.length : 0;
            }
          }
          class ft {
            constructor(e3, t3) {
              this.sink = e3, this.callback = t3, this.records = /* @__PURE__ */ new Map(), this.seq = 0;
            }
            start(e3) {
              return !this.isRunning() && (this.startTime = Date.now(), this.records.clear(), this.interval = setInterval((() => {
                Date.now() - this.startTime >= e3.duration ? this.stop() : this.sendRequest(e3.requestSize, e3.responseSize);
              }).bind(this), Math.floor(1e3 / e3.rps)), true);
            }
            stop() {
              this.interval && (clearInterval(this.interval), this.interval = void 0, this.callback(this.produceResult()));
            }
            produceResult() {
              const e3 = new Map(this.records);
              return { records: e3, dataChannelRtt: Math.ceil(Array.from(this.records.values()).reduce(((e4, t3) => e4 + (t3.playerReceivedTimestamp - t3.playerSentTimestamp)), 0) / this.records.size), playerToStreamerTime: Math.ceil(Array.from(this.records.values()).reduce(((e4, t3) => e4 + (t3.streamerReceivedTimestamp - t3.playerSentTimestamp)), 0) / this.records.size), streamerToPlayerTime: Math.ceil(Array.from(this.records.values()).reduce(((e4, t3) => e4 + (t3.playerReceivedTimestamp - t3.streamerSentTimestamp)), 0) / this.records.size), exportLatencyAsCSV: () => {
                let t3 = "Timestamp;RTT;PlayerToStreamer;StreamerToPlayer;\n";
                return e3.forEach(((e4) => {
                  t3 += e4.playerSentTimestamp + ";", t3 += e4.playerReceivedTimestamp - e4.playerSentTimestamp + ";", t3 += e4.streamerReceivedTimestamp - e4.playerSentTimestamp + ";", t3 += e4.playerReceivedTimestamp - e4.streamerSentTimestamp + ";", t3 += "\n";
                })), t3;
              } };
            }
            isRunning() {
              return !!this.interval;
            }
            receive(t3) {
              if (!this.isRunning()) return;
              if (!t3) return void e2.Error(e2.GetStackTrace(), "Undefined response from server");
              let s3 = this.records.get(t3.Seq);
              s3 && s3.update(t3);
            }
            sendRequest(e3, t3) {
              let s3 = this.createRequest(e3, t3), n2 = new Ct(s3);
              this.records.set(n2.seq, n2), this.sink(s3);
            }
            createRequest(e3, t3) {
              return { Seq: this.seq++, FillResponseSize: t3, Filler: e3 ? "A".repeat(e3) : "" };
            }
          }
          class Tt {
            constructor(e3, t3) {
              this.allowConsoleCommands = false, this.config = e3, (null == t3 ? void 0 : t3.videoElementParent) && (this._videoElementParent = t3.videoElementParent), this._eventEmitter = new ce(), this.configureSettings(), this.setWebRtcPlayerController(new mt(this.config, this)), this.onScreenKeyboardHelper = new vt(this.videoElementParent), this.onScreenKeyboardHelper.unquantizeAndDenormalizeUnsigned = (e4, t4) => this._webRtcController.requestUnquantizedAndDenormalizeUnsigned(e4, t4), this._activateOnScreenKeyboard = (e4) => this.onScreenKeyboardHelper.showOnScreenKeyboard(e4), this._webXrController = new St(this._webRtcController), this._setupWebRtcTCPRelayDetection = this._setupWebRtcTCPRelayDetection.bind(this), this._eventEmitter.addEventListener("webRtcConnected", ((e4) => {
                this._eventEmitter.addEventListener("statsReceived", this._setupWebRtcTCPRelayDetection);
              }));
            }
            get videoElementParent() {
              return this._videoElementParent || (this._videoElementParent = document.createElement("div"), this._videoElementParent.id = "videoElementParent"), this._videoElementParent;
            }
            configureSettings() {
              this.config._addOnSettingChangedListener(he.IsQualityController, ((e3) => {
                true !== e3 || this._webRtcController.isQualityController || this._webRtcController.sendRequestQualityControlOwnership();
              })), this.config._addOnSettingChangedListener(he.AFKDetection, ((e3) => {
                this._webRtcController.setAfkEnabled(e3);
              })), this.config._addOnSettingChangedListener(he.MatchViewportResolution, (() => {
                this._webRtcController.videoPlayer.updateVideoStreamSize();
              })), this.config._addOnSettingChangedListener(he.HoveringMouseMode, ((e3) => {
                this.config.setFlagLabel(he.HoveringMouseMode, `Control Scheme: ${e3 ? "Hovering" : "Locked"} Mouse`), this._webRtcController.setMouseInputEnabled(this.config.isFlagEnabled(he.MouseInput));
              })), this.config._addOnSettingChangedListener(he.KeyboardInput, ((e3) => {
                this._webRtcController.setKeyboardInputEnabled(e3);
              })), this.config._addOnSettingChangedListener(he.MouseInput, ((e3) => {
                this._webRtcController.setMouseInputEnabled(e3);
              })), this.config._addOnSettingChangedListener(he.FakeMouseWithTouches, ((e3) => {
                this._webRtcController.setTouchInputEnabled(this.config.isFlagEnabled(he.TouchInput));
              })), this.config._addOnSettingChangedListener(he.TouchInput, ((e3) => {
                this._webRtcController.setTouchInputEnabled(e3);
              })), this.config._addOnSettingChangedListener(he.GamepadInput, ((e3) => {
                this._webRtcController.setGamePadInputEnabled(e3);
              })), this.config._addOnNumericSettingChangedListener(ge.MinQP, ((t3) => {
                e2.Log(e2.GetStackTrace(), "--------  Sending MinQP  --------", 7), this._webRtcController.sendEncoderMinQP(t3), e2.Log(e2.GetStackTrace(), "-------------------------------------------", 7);
              })), this.config._addOnNumericSettingChangedListener(ge.MaxQP, ((t3) => {
                e2.Log(e2.GetStackTrace(), "--------  Sending encoder settings  --------", 7), this._webRtcController.sendEncoderMaxQP(t3), e2.Log(e2.GetStackTrace(), "-------------------------------------------", 7);
              })), this.config._addOnNumericSettingChangedListener(ge.WebRTCMinBitrate, ((t3) => {
                e2.Log(e2.GetStackTrace(), "--------  Sending web rtc settings  --------", 7), this._webRtcController.sendWebRTCMinBitrate(1e3 * t3), e2.Log(e2.GetStackTrace(), "-------------------------------------------", 7);
              })), this.config._addOnNumericSettingChangedListener(ge.WebRTCMaxBitrate, ((t3) => {
                e2.Log(e2.GetStackTrace(), "--------  Sending web rtc settings  --------", 7), this._webRtcController.sendWebRTCMaxBitrate(1e3 * t3), e2.Log(e2.GetStackTrace(), "-------------------------------------------", 7);
              })), this.config._addOnNumericSettingChangedListener(ge.WebRTCFPS, ((t3) => {
                e2.Log(e2.GetStackTrace(), "--------  Sending web rtc settings  --------", 7), this._webRtcController.sendWebRTCFps(t3), e2.Log(e2.GetStackTrace(), "-------------------------------------------", 7);
              })), this.config._addOnOptionSettingChangedListener(ve.PreferredCodec, ((e3) => {
                this._webRtcController && this._webRtcController.setPreferredCodec(e3);
              })), this.config._registerOnChangeEvents(this._eventEmitter);
            }
            _activateOnScreenKeyboard(e3) {
              throw new Error("Method not implemented.");
            }
            _onInputControlOwnership(e3) {
              this._inputController = e3;
            }
            setWebRtcPlayerController(e3) {
              this._webRtcController = e3, this._webRtcController.setPreferredCodec(this.config.getSettingOption(ve.PreferredCodec).selected), this._webRtcController.resizePlayerStyle(), this.checkForAutoConnect();
            }
            connect() {
              this._eventEmitter.dispatchEvent(new W()), this._webRtcController.connectToSignallingServer();
            }
            reconnect() {
              this._eventEmitter.dispatchEvent(new K()), this._webRtcController.tryReconnect("Reconnecting...");
            }
            disconnect() {
              this._eventEmitter.dispatchEvent(new N()), this._webRtcController.close();
            }
            play() {
              this._onStreamLoading(), this._webRtcController.playStream();
            }
            checkForAutoConnect() {
              this.config.isFlagEnabled(he.AutoConnect) && (this._onWebRtcAutoConnect(), this._webRtcController.connectToSignallingServer());
            }
            unmuteMicrophone(t3 = false) {
              if (!this.config.isFlagEnabled("UseMic")) return t3 ? (this.config.setFlagEnabled("UseMic", true), void this.reconnect()) : void e2.Warning(e2.GetStackTrace(), "Trying to unmute mic, but PixelStreaming was initialized with no microphone track. Call with forceEnable == true to re-connect with a mic track.");
              this.setMicrophoneMuted(false);
            }
            muteMicrophone() {
              this.config.isFlagEnabled("UseMic") ? this.setMicrophoneMuted(true) : e2.Info(e2.GetStackTrace(), "Trying to mute mic, but PixelStreaming has no microphone track, so sending sound is already disabled.");
            }
            setMicrophoneMuted(e3) {
              var t3, s3, n2, r2;
              for (const i2 of null !== (r2 = null === (n2 = null === (s3 = null === (t3 = this._webRtcController) || void 0 === t3 ? void 0 : t3.peerConnectionController) || void 0 === s3 ? void 0 : s3.peerConnection) || void 0 === n2 ? void 0 : n2.getTransceivers()) && void 0 !== r2 ? r2 : []) Fe.canTransceiverSendAudio(i2) && (i2.sender.track.enabled = !e3);
            }
            _onWebRtcAutoConnect() {
              this._eventEmitter.dispatchEvent(new D());
            }
            _onWebRtcSdp() {
              this._eventEmitter.dispatchEvent(new F());
            }
            _onStreamLoading() {
              this._eventEmitter.dispatchEvent(new V());
            }
            _onDisconnect(e3, t3) {
              this._eventEmitter.dispatchEvent(new G({ eventString: e3, allowClickToReconnect: t3 }));
            }
            _onWebRtcConnecting() {
              this._eventEmitter.dispatchEvent(new O());
            }
            _onWebRtcConnected() {
              this._eventEmitter.dispatchEvent(new I());
            }
            _onWebRtcFailed() {
              this._eventEmitter.dispatchEvent(new U());
            }
            _onVideoInitialized() {
              this._eventEmitter.dispatchEvent(new H()), this._videoStartTime = Date.now();
            }
            _onLatencyTestResult(e3) {
              this._eventEmitter.dispatchEvent(new ee({ latencyTimings: e3 }));
            }
            _onDataChannelLatencyTestResponse(e3) {
              this._eventEmitter.dispatchEvent(new te({ response: e3 }));
            }
            _onVideoStats(e3) {
              this._videoStartTime && void 0 !== this._videoStartTime || (this._videoStartTime = Date.now()), e3.handleSessionStatistics(this._videoStartTime, this._inputController, this._webRtcController.videoAvgQp), this._eventEmitter.dispatchEvent(new J({ aggregatedStats: e3 }));
            }
            _onVideoEncoderAvgQP(e3) {
              this._eventEmitter.dispatchEvent(new A({ avgQP: e3 }));
            }
            _onInitialSettings(t3) {
              var s3;
              this._eventEmitter.dispatchEvent(new ne({ settings: t3 })), t3.PixelStreamingSettings && (this.allowConsoleCommands = null !== (s3 = t3.PixelStreamingSettings.AllowPixelStreamingCommands) && void 0 !== s3 && s3, false === this.allowConsoleCommands && e2.Info(e2.GetStackTrace(), "-AllowPixelStreamingCommands=false, sending arbitrary console commands from browser to UE is disabled."));
              const n2 = this.config.useUrlParams, r2 = new URLSearchParams(window.location.search);
              e2.Info(e2.GetStackTrace(), `using URL parameters ${n2}`), t3.EncoderSettings && (this.config.setNumericSetting(ge.MinQP, n2 && r2.has(ge.MinQP) ? Number.parseFloat(r2.get(ge.MinQP)) : t3.EncoderSettings.MinQP), this.config.setNumericSetting(ge.MaxQP, n2 && r2.has(ge.MaxQP) ? Number.parseFloat(r2.get(ge.MaxQP)) : t3.EncoderSettings.MaxQP)), t3.WebRTCSettings && (this.config.setNumericSetting(ge.WebRTCMinBitrate, n2 && r2.has(ge.WebRTCMinBitrate) ? Number.parseFloat(r2.get(ge.WebRTCMinBitrate)) : t3.WebRTCSettings.MinBitrate / 1e3), this.config.setNumericSetting(ge.WebRTCMaxBitrate, n2 && r2.has(ge.WebRTCMaxBitrate) ? Number.parseFloat(r2.get(ge.WebRTCMaxBitrate)) : t3.WebRTCSettings.MaxBitrate / 1e3), this.config.setNumericSetting(ge.WebRTCFPS, n2 && r2.has(ge.WebRTCFPS) ? Number.parseFloat(r2.get(ge.WebRTCFPS)) : t3.WebRTCSettings.FPS));
            }
            _onQualityControlOwnership(e3) {
              this.config.setFlagEnabled(he.IsQualityController, e3);
            }
            _onPlayerCount(e3) {
              this._eventEmitter.dispatchEvent(new le({ count: e3 }));
            }
            _setupWebRtcTCPRelayDetection(e3) {
              let t3 = e3.data.aggregatedStats.getActiveCandidatePair();
              if (null != t3) {
                let s3 = e3.data.aggregatedStats.localCandidates.find(((e4) => e4.id == t3.localCandidateId), null);
                null != s3 && "relay" == s3.candidateType && "tcp" == s3.relayProtocol && this._eventEmitter.dispatchEvent(new de()), this._eventEmitter.removeEventListener("statsReceived", this._setupWebRtcTCPRelayDetection);
              }
            }
            requestLatencyTest() {
              return !!this._webRtcController.videoPlayer.isVideoReady() && (this._webRtcController.sendLatencyTest(), true);
            }
            requestDataChannelLatencyTest(e3) {
              return !!this._webRtcController.videoPlayer.isVideoReady() && (this._dataChannelLatencyTestController || (this._dataChannelLatencyTestController = new ft(this._webRtcController.sendDataChannelLatencyTest.bind(this._webRtcController), ((e4) => {
                this._eventEmitter.dispatchEvent(new se({ result: e4 }));
              })), this.addEventListener("dataChannelLatencyTestResponse", (({ data: { response: e4 } }) => {
                this._dataChannelLatencyTestController.receive(e4);
              }))), this._dataChannelLatencyTestController.start(e3));
            }
            requestShowFps() {
              return !!this._webRtcController.videoPlayer.isVideoReady() && (this._webRtcController.sendShowFps(), true);
            }
            requestIframe() {
              return !!this._webRtcController.videoPlayer.isVideoReady() && (this._webRtcController.sendIframeRequest(), true);
            }
            emitUIInteraction(e3) {
              return !!this._webRtcController.videoPlayer.isVideoReady() && (this._webRtcController.emitUIInteraction(e3), true);
            }
            emitCommand(e3) {
              return !(!this._webRtcController.videoPlayer.isVideoReady() || !this.allowConsoleCommands && "ConsoleCommand" in e3 || (this._webRtcController.emitCommand(e3), 0));
            }
            emitConsoleCommand(e3) {
              return !(!this.allowConsoleCommands || !this._webRtcController.videoPlayer.isVideoReady() || (this._webRtcController.emitConsoleCommand(e3), 0));
            }
            addResponseEventListener(e3, t3) {
              this._webRtcController.responseController.addResponseEventListener(e3, t3);
            }
            removeResponseEventListener(e3) {
              this._webRtcController.responseController.removeResponseEventListener(e3);
            }
            dispatchEvent(e3) {
              return this._eventEmitter.dispatchEvent(e3);
            }
            addEventListener(e3, t3) {
              this._eventEmitter.addEventListener(e3, t3);
            }
            removeEventListener(e3, t3) {
              this._eventEmitter.removeEventListener(e3, t3);
            }
            toggleXR() {
              this.webXrController.xrClicked();
            }
            setSignallingUrlBuilder(e3) {
              this._webRtcController.signallingUrlBuilder = e3;
            }
            get webSocketController() {
              return this._webRtcController.webSocketController;
            }
            get webXrController() {
              return this._webXrController;
            }
            registerMessageHandler(t3, s3, n2) {
              s3 !== Oe.FromStreamer || void 0 !== n2 ? s3 === Oe.ToStreamer && void 0 === n2 ? this._webRtcController.streamMessageController.registerMessageHandler(s3, t3, ((e3) => this._webRtcController.sendMessageController.sendMessageToStreamer(t3, e3))) : this._webRtcController.streamMessageController.registerMessageHandler(s3, t3, ((e3) => n2(e3))) : e2.Warning(e2.GetStackTrace(), `Unable to register an undefined handler for ${t3}`);
            }
            get toStreamerHandlers() {
              return this._webRtcController.streamMessageController.toStreamerHandlers;
            }
            isReconnecting() {
              return this._webRtcController.isReconnecting;
            }
          }
          class Et {
          }
        })(), r;
      })()));
    }
  });

  // player.js
  var { Config, PixelStreaming, Flags, TextParameters, NumericParameters } = require_lib_pixelstreamingfrontend();
  var PixelStreamingPlayer = class {
    constructor({ container, signallingUrl, debug = false, maxResolution = { width: 1920, height: 1080 }, renderScale = 1, blockedKeys = ["Backquote", "F1", "F2", "F3", "F4", "F5"] }) {
      if (!(container instanceof HTMLElement)) throw new Error("container \u5FC5\u987B\u662F\u9875\u9762\u5143\u7D20");
      if (!signallingUrl || !/^wss?:\/\//i.test(signallingUrl)) throw new Error("\u8BF7\u914D\u7F6E ws:// \u6216 wss:// \u4FE1\u4EE4\u5730\u5740");
      if (!maxResolution || !Number.isInteger(maxResolution.width) || !Number.isInteger(maxResolution.height) || maxResolution.width < 2 || maxResolution.height < 2) throw new RangeError("maxResolution \u5BBD\u9AD8\u5FC5\u987B\u662F\u5927\u4E8E\u7B49\u4E8E 2 \u7684\u6574\u6570");
      this.container = container;
      this.debug = debug;
      this.blockedKeys = new Set(blockedKeys);
      this.events = /* @__PURE__ */ new Map();
      this.scale = 1;
      this.maxResolution = maxResolution;
      this.connected = false;
      this.inputBlocked = false;
      this.pressedKeys = /* @__PURE__ */ new Map();
      this.stopped = true;
      this.lastSize = "";
      this.config = new Config({ initialSettings: {
        [TextParameters.SignallingServerUrl]: signallingUrl,
        [Flags.HoveringMouseMode]: true,
        [Flags.WaitForStreamer]: true,
        [Flags.SuppressBrowserKeys]: false,
        [Flags.StartVideoMuted]: true,
        [NumericParameters.MaxReconnectAttempts]: 0
      } });
      this.stream = new PixelStreaming(this.config, { videoElementParent: container });
      this.video = container.querySelector("video");
      const factory = this.stream._webRtcController.inputClassesFactory;
      const registerKeyboard = factory.registerKeyBoard.bind(factory);
      factory.registerKeyBoard = (config) => {
        const keyboard = registerKeyboard(config);
        for (const method of ["handleOnKeyDown", "handleOnKeyUp", "handleOnKeyPress"]) {
          const original = keyboard[method].bind(keyboard);
          keyboard[method] = (event) => {
            const editable = event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]');
            if (this.inputBlocked || editable || event.code === "F11" || !this.debug && this.blockedKeys.has(event.code)) return;
            if (method === "handleOnKeyDown") this.pressedKeys.set(event.code, event);
            if (method === "handleOnKeyUp") this.pressedKeys.delete(event.code);
            original(event);
          };
        }
        this.keyboard = keyboard;
        return keyboard;
      };
      this.onContext = (event) => event.preventDefault();
      this.onPointer = (event) => {
        if (event.button === 2) container.setPointerCapture(event.pointerId);
      };
      this.onVideoResize = () => {
        window.dispatchEvent(new Event("resize"));
        this.emit("resize");
      };
      container.addEventListener("contextmenu", this.onContext);
      container.addEventListener("pointerdown", this.onPointer);
      this.video.addEventListener("resize", this.onVideoResize);
      this.observer = new ResizeObserver(() => this.scheduleSize());
      this.observer.observe(container);
      this.stream.addEventListener("playStream", () => {
        this.connected = true;
        this.lastSize = "";
        this.scheduleSize();
        this.emit("connected");
      });
      this.stream.addEventListener("playStreamRejected", () => this.emit("playrejected"));
      this.stream.addEventListener("webRtcDisconnected", () => {
        this.connected = false;
        this.lastSize = "";
        this.emit("disconnected");
      });
      this.stream.webSocketController.onClose.addEventListener("close", ({ detail }) => {
        if (detail.code !== 4001) return;
        this.stopped = true;
        this.connected = false;
        clearInterval(this.retryTimer);
        this.emit("ueExited");
      });
      this.stream.addEventListener("webRtcFailed", () => this.emit("error"));
      this.stream.addEventListener("statsReceived", ({ data: { aggregatedStats } }) => {
        const v = aggregatedStats.inboundVideoStats;
        this.emit("stats", { width: v.frameWidth, height: v.frameHeight, bitrate: v.bitrate, fps: v.framesPerSecond });
      });
      this.stream.addEventListener("videoEncoderAvgQP", ({ data: { avgQP } }) => this.emit("qp", avgQP));
      this.stream.addResponseEventListener("player", (payload) => {
        let message = payload;
        try {
          message = JSON.parse(payload);
        } catch {
        }
        this.emit("message", message);
      });
      this.setRenderScale(renderScale);
      this.retryTimer = setInterval(() => {
        if (this.stopped || this.connected) return;
        const socket = this.stream.webSocketController.webSocket;
        if (!socket || socket.readyState === WebSocket.CLOSED) this.stream.connect();
        else if (socket.readyState === WebSocket.OPEN) this.stream.reconnect();
      }, 7e3);
    }
    on(name, handler) {
      if (!this.events.has(name)) this.events.set(name, /* @__PURE__ */ new Set());
      this.events.get(name).add(handler);
      return this;
    }
    off(name, handler) {
      this.events.get(name)?.delete(handler);
      return this;
    }
    emit(name, data) {
      for (const handler of this.events.get(name) || []) handler(data);
    }
    connect() {
      this.stopped = false;
      this.stream.connect();
    }
    reconnect() {
      if (!this.stopped) this.stream.reconnect();
    }
    disconnect() {
      this.stopped = true;
      this.connected = false;
      this.stream.disconnect();
    }
    play() {
      this.stream.play();
    }
    send(message) {
      if (!this.stream._webRtcController.dataChannelSender.canSend()) return false;
      return this.stream.emitUIInteraction(message);
    }
    setInputBlocked(blocked) {
      if (blocked === this.inputBlocked) return;
      if (blocked) {
        for (const event of this.pressedKeys.values()) this.keyboard?.handleOnKeyUp(event);
        this.pressedKeys.clear();
        const handlers = this.stream.toStreamerHandlers;
        if (this.connected && handlers.get("MouseUp")) for (let button = 0; button < 5; button++) handlers.get("MouseUp")([button, 32767, 32767]);
        if (document.pointerLockElement) document.exitPointerLock();
      }
      this.inputBlocked = blocked;
    }
    disableScreenMessages() {
      return this.stream.emitConsoleCommand("DisableAllScreenMessages");
    }
    setMuted(muted) {
      this.config.setFlagEnabled(Flags.StartVideoMuted, Boolean(muted));
      this.stream.play();
    }
    setRenderScale(scale) {
      if (!Number.isFinite(scale) || scale < 0.5 || scale > 2) throw new RangeError("renderScale \u5FC5\u987B\u5728 0.5 \u5230 2 \u4E4B\u95F4");
      this.scale = scale;
      this.scheduleSize();
    }
    scheduleSize() {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => this.requestSize(), 300);
    }
    requestSize() {
      const { clientWidth: width, clientHeight: height } = this.container;
      if (!width || !height) return;
      const desiredWidth = width * this.scale;
      const desiredHeight = height * this.scale;
      const limit = Math.min(1, this.maxResolution.width / desiredWidth, this.maxResolution.height / desiredHeight);
      const w = Math.max(2, Math.floor(desiredWidth * limit / 2) * 2);
      const h = Math.max(2, Math.floor(desiredHeight * limit / 2) * 2);
      const size = `${w}x${h}`;
      if (size !== this.lastSize && this.stream.emitCommand({ "Resolution.Width": w, "Resolution.Height": h })) this.lastSize = size;
    }
    destroy() {
      clearTimeout(this.resizeTimer);
      clearInterval(this.retryTimer);
      this.observer.disconnect();
      this.disconnect();
      this.container.removeEventListener("contextmenu", this.onContext);
      this.container.removeEventListener("pointerdown", this.onPointer);
      this.video.removeEventListener("resize", this.onVideoResize);
      this.events.clear();
    }
  };
  window.PixelStreamingPlayer = PixelStreamingPlayer;
})();
